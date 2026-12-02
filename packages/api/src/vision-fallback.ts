import { parseVisionObservations, visionObservationsJsonSchema } from '../../core/src/index.ts';
import type { AnalyzeRequest, VisionObservations } from '../../core/src/index.ts';
import type { ApiConfig } from './config.ts';
import { ApiError } from './errors.ts';
import { analyzeVision, VISION_PROMPT } from './vision.ts';

export type VisionProvider = 'gemini' | 'groq' | 'openrouter' | 'openai';
export interface VisionResult { provider: VisionProvider; model: string; observations: VisionObservations }
type Fetch = typeof fetch;
const COOLDOWN_MS = 60 * 60_000;

// Gemini can reject large constrained grammars. Runtime validation still enforces these bounds.
function geminiSchema(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(geminiSchema);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).filter(([key]) => !['maxItems', 'minItems', 'minimum', 'maximum', 'minLength', 'maxLength'].includes(key)).map(([key, item]) => [key, geminiSchema(item)]));
}

export function configuredProviders(config: ApiConfig): Array<{ provider: VisionProvider; model: string }> {
  const free: Array<{ provider: VisionProvider; model: string }> = [];
  if (config.geminiApiKey) free.push({ provider: 'gemini', model: config.geminiModel });
  if (config.groqApiKey) free.push({ provider: 'groq', model: config.groqModel });
  if (config.openrouterApiKey && config.openrouterModel.endsWith(':free')) free.push({ provider: 'openrouter', model: config.openrouterModel });
  const otherKeyPresent = Boolean(config.geminiApiKey || config.groqApiKey || config.openrouterApiKey);
  if (config.apiKey && (!otherKeyPresent || config.allowOpenAiFallback)) free.push({ provider: 'openai', model: config.visionModel });
  return free;
}

function checkedObservations(text: string, request: AnalyzeRequest): VisionObservations {
  try { return parseVisionObservations(JSON.parse(text), request.images.map((image) => image.id)); }
  catch { throw new ApiError(502, 'vision_invalid_observations', 'AI results did not pass validation. No board reconstruction was generated from them.'); }
}

async function postJson(url: string, key: string, body: unknown, fetcher: Fetch, signal?: AbortSignal, google = false): Promise<unknown> {
  let response: Response;
  try {
    response = await fetcher(url, {
      method: 'POST',
      headers: { [google ? 'x-goog-api-key' : 'Authorization']: google ? key : `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(90_000)]) : AbortSignal.timeout(90_000),
    });
  } catch { throw new ApiError(502, 'vision_unreachable', 'Could not reach the vision API, or the request timed out.'); }
  if (response.status === 429) throw new ApiError(429, 'vision_rate_limited', 'The vision API has reached its rate limit.');
  if ([401, 403].includes(response.status)) throw new ApiError(503, 'vision_credentials', 'The API key is invalid or does not have access to the configured model.');
  if (!response.ok) throw new ApiError(502, 'vision_rejected', 'The vision API rejected the request. Check the model and server configuration.');
  try { return await response.json(); }
  catch { throw new ApiError(502, 'vision_invalid_response', 'The vision API returned unreadable data.'); }
}

async function callGemini(request: AnalyzeRequest, config: ApiConfig, fetcher: Fetch, signal?: AbortSignal): Promise<VisionObservations> {
  const parts: unknown[] = [{ text: VISION_PROMPT }];
  for (const image of request.images) {
    const match = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/s.exec(image.dataUrl);
    if (!match) throw new ApiError(400, 'invalid_image', 'The image has an invalid format.');
    parts.push({ text: `imageId=${image.id}; side=${image.side}` });
    parts.push({ inlineData: { mimeType: match[1], data: match[2] } });
  }
  const result = await postJson(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.geminiModel)}:generateContent`,
    config.geminiApiKey,
    { contents: [{ role: 'user', parts }], generationConfig: { responseMimeType: 'application/json', responseJsonSchema: geminiSchema(visionObservationsJsonSchema), maxOutputTokens: 8000 } },
    fetcher, signal, true,
  );
  const payload = result as { candidates?: Array<{ finishReason?: string; content?: { parts?: Array<{ text?: string }> } }> } | null;
  const candidate = payload?.candidates?.[0];
  if (!candidate || candidate.finishReason === 'SAFETY') throw new ApiError(422, 'vision_refused', 'The model could not analyze this photo.');
  if (candidate.finishReason && candidate.finishReason !== 'STOP') throw new ApiError(502, 'vision_incomplete', 'Analysis did not finish.');
  if (!Array.isArray(candidate.content?.parts)) throw new ApiError(502, 'vision_invalid_response', 'The analysis results are missing.');
  const text = candidate.content.parts.map((part) => typeof part?.text === 'string' ? part.text : '').join('');
  if (!text) throw new ApiError(502, 'vision_invalid_response', 'The analysis results are missing.');
  return checkedObservations(text, request);
}

async function callChat(provider: 'groq' | 'openrouter', request: AnalyzeRequest, config: ApiConfig, fetcher: Fetch, signal?: AbortSignal): Promise<VisionObservations> {
  const groq = provider === 'groq';
  const key = groq ? config.groqApiKey : config.openrouterApiKey;
  const model = groq ? config.groqModel : config.openrouterModel;
  const base = groq ? 'https://api.groq.com/openai/v1' : 'https://openrouter.ai/api/v1';
  const content: unknown[] = [];
  for (const image of request.images) {
    content.push({ type: 'text', text: `imageId=${image.id}; side=${image.side}` });
    content.push({ type: 'image_url', image_url: { url: image.dataUrl } });
  }
  const result = await postJson(`${base}/chat/completions`, key, {
    model,
    messages: [{ role: 'system', content: VISION_PROMPT }, { role: 'user', content }],
    response_format: { type: 'json_schema', json_schema: { name: 'boardcheck_observations', strict: true, schema: visionObservationsJsonSchema } },
    max_completion_tokens: 8000,
  }, fetcher, signal);
  const payload = result as { choices?: Array<{ finish_reason?: string; message?: { content?: string; refusal?: string } }> } | null;
  const choice = payload?.choices?.[0];
  if (choice?.message?.refusal) throw new ApiError(422, 'vision_refused', 'The model could not analyze this photo.');
  if (!choice || choice.finish_reason === 'length') throw new ApiError(502, 'vision_incomplete', 'Analysis did not finish.');
  if (typeof choice.message?.content !== 'string') throw new ApiError(502, 'vision_invalid_response', 'The analysis results are missing.');
  return checkedObservations(choice.message.content, request);
}

export function createVisionRouter(config: ApiConfig, fetcher: Fetch = fetch, now: () => number = Date.now) {
  const blockedUntil = new Map<VisionProvider, number>();
  return async (request: AnalyzeRequest, signal?: AbortSignal): Promise<VisionResult> => {
    const providers = configuredProviders(config);
    if (!providers.length) throw new ApiError(503, 'vision_not_configured', 'Configure a vision API key on the server.');
    let lastError: ApiError | undefined;
    for (const { provider, model } of providers) {
      if ((blockedUntil.get(provider) || 0) > now()) continue;
      if (signal?.aborted) throw new ApiError(499, 'request_cancelled', 'The request was canceled.');
      try {
        const observations = provider === 'gemini' ? await callGemini(request, config, fetcher, signal)
          : provider === 'openai' ? await analyzeVision(request, config, fetcher, signal)
          : await callChat(provider, request, config, fetcher, signal);
        return { provider, model, observations };
      } catch (error) {
        if (!(error instanceof ApiError)) throw error;
        if (signal?.aborted) throw error;
        lastError = error;
        if (error.code === 'vision_refused' || error.status === 400) throw error;
        if (error.status === 429 || error.code === 'vision_credentials') blockedUntil.set(provider, now() + COOLDOWN_MS);
      }
    }
    throw lastError || new ApiError(429, 'vision_rate_limited', 'The configured APIs have temporarily reached their limits. Try again later.');
  };
}
