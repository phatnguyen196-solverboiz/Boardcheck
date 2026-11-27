import type { IncomingMessage, ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import { parseAnalyzeRequest, parsePhysicsInput, pendingPhysicsAssessment, ValidationError } from '../../core/src/index.ts';
import type { VisionObservations } from '../../core/src/index.ts';
import type { ApiConfig } from './config.ts';
import { ApiError } from './errors.ts';
import { inspectImage, MAX_IMAGES, MAX_IMAGE_BYTES, MAX_BODY_BYTES } from './images.ts';
import { configuredProviders, createVisionRouter } from './vision-fallback.ts';
import { predictPhysics } from './physics.ts';

interface Dependencies { fetcher?: typeof fetch; now?: () => number }
interface AnalysisRecord { observations: VisionObservations; expiresAt: number }

function send(response: ServerResponse, status: number, payload: unknown) {
  if (response.destroyed || response.writableEnded) return;
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  response.end(JSON.stringify(payload));
}

async function readJson(request: IncomingMessage): Promise<unknown> {
  if (!request.headers['content-type']?.startsWith('application/json')) throw new ApiError(415, 'json_required', 'Yêu cầu phải dùng application/json.');
  if (Number(request.headers['content-length'] || 0) > MAX_BODY_BYTES) {
    request.resume();
    throw new ApiError(413, 'request_too_large', 'Tổng yêu cầu ảnh vượt giới hạn.');
  }
  const body = await new Promise<string>((resolve, reject) => {
    let size = 0;
    let done = false;
    const chunks: Buffer[] = [];
    request.on('data', (chunk: Buffer) => {
      if (done) return;
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        done = true; chunks.length = 0;
        reject(new ApiError(413, 'request_too_large', 'Tổng yêu cầu ảnh vượt giới hạn.'));
      } else chunks.push(chunk);
    });
    request.on('end', () => { if (!done) { done = true; resolve(Buffer.concat(chunks).toString('utf8')); } });
    request.on('error', () => { if (!done) { done = true; reject(new ApiError(400, 'request_interrupted', 'Tải ảnh chưa hoàn tất.')); } });
  });
  try { return JSON.parse(body); } catch { throw new ApiError(400, 'invalid_json', 'Dữ liệu yêu cầu không phải JSON hợp lệ.'); }
}

export function createApiHandler(config: ApiConfig, dependencies: Dependencies = {}) {
  const fetcher = dependencies.fetcher || fetch;
  const now = dependencies.now || Date.now;
  const analyzeVision = createVisionRouter(config, fetcher, now);
  const analyses = new Map<string, AnalysisRecord>();
  let inFlight = 0;
  let rateWindow = now();
  let requestCount = 0;
  const allowedOrigins = new Set(['http://127.0.0.1:5173', 'http://localhost:5173', 'http://127.0.0.1:4173', 'http://localhost:4173', `http://127.0.0.1:${config.port}`]);

  return async (request: IncomingMessage, response: ServerResponse) => {
    try {
      const path = new URL(request.url || '/', 'http://localhost').pathname;
      const origin = request.headers.origin;
      if (origin && !allowedOrigins.has(origin)) throw new ApiError(403, 'origin_not_allowed', 'Nguồn yêu cầu chưa được cho phép.');
      if (request.method === 'GET' && path === '/api/status') {
        send(response, 200, {
          version: '0.1.0',
          vision: { configured: configuredProviders(config).length > 0, provider: configuredProviders(config)[0]?.provider || null, model: configuredProviders(config)[0]?.model || null, providers: configuredProviders(config) },
          physics: { configured: Boolean(config.pinnServiceUrl) },
          limits: { maxImages: MAX_IMAGES, maxImageBytes: MAX_IMAGE_BYTES },
        });
        return;
      }
      if (request.method !== 'POST' || !['/api/analyze', '/api/physics/predict'].includes(path)) {
        throw new ApiError(404, 'not_found', 'Không có API này.');
      }
      if (now() - rateWindow >= 60_000) { rateWindow = now(); requestCount = 0; }
      if (requestCount >= 10 || inFlight >= 2) throw new ApiError(429, 'busy', 'Đang có nhiều yêu cầu. Vui lòng chờ rồi thử lại.');
      const body = await readJson(request);
      // Bodies finish asynchronously: check again and reserve without an intervening await.
      if (now() - rateWindow >= 60_000) { rateWindow = now(); requestCount = 0; }
      if (requestCount >= 10 || inFlight >= 2) throw new ApiError(429, 'busy', 'Đang có nhiều yêu cầu. Vui lòng chờ rồi thử lại.');
      requestCount += 1;
      inFlight += 1;
      try {
        if (path === '/api/analyze') {
          const input = parseAnalyzeRequest(body);
          if (input.images.length > MAX_IMAGES) throw new ApiError(400, 'too_many_images', 'Mỗi lần phân tích tối đa hai ảnh.');
          const images = input.images.map(inspectImage);
          const abort = new AbortController();
          response.once('close', () => { if (!response.writableEnded) abort.abort(); });
          const vision = await analyzeVision(input, abort.signal);
          const observations = vision.observations;
          const id = randomUUID();
          for (const [key, record] of analyses) if (record.expiresAt < now()) analyses.delete(key);
          if (analyses.size >= 20) analyses.delete(analyses.keys().next().value!);
          analyses.set(id, { observations, expiresAt: now() + 60 * 60_000 });
          send(response, 200, {
            id, createdAt: new Date(now()).toISOString(), images,
            vision,
            physics: pendingPhysicsAssessment(),
          });
        } else {
          if (!body || typeof body !== 'object') throw new ApiError(400, 'invalid_physics_request', 'Thiếu phiên phân tích và dữ liệu vật lý.');
          const payload = body as { analysisId?: unknown; input?: unknown };
          const record = typeof payload.analysisId === 'string' ? analyses.get(payload.analysisId) : undefined;
          if (!record || record.expiresAt < now()) throw new ApiError(400, 'analysis_required', 'Cần một phiên phân tích ảnh còn hiệu lực trước khi dự đoán PINN.');
          const componentIds = record.observations.components.map((item) => item.id);
          const input = parsePhysicsInput(payload.input, componentIds);
          send(response, 200, await predictPhysics(input, componentIds, config.pinnServiceUrl, fetcher));
        }
      } finally { inFlight -= 1; }
    } catch (error) {
      if (error instanceof ApiError) send(response, error.status, { error: { code: error.code, message: error.message } });
      else if (error instanceof ValidationError) send(response, 400, { error: { code: 'invalid_input', message: error.message } });
      else send(response, 500, { error: { code: 'internal_error', message: 'Máy chủ chưa xử lý được yêu cầu. Dữ liệu ảnh và khóa không được ghi vào log.' } });
    }
  };
}
