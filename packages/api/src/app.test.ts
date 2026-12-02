import { createServer } from 'node:http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApiHandler } from './app.ts';
import { loadConfig } from './config.ts';

const servers: ReturnType<typeof createServer>[] = [];
afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => new Promise<void>((resolve) => { server.closeAllConnections(); server.close(() => resolve()); })));
});
async function start(key = '', fetcher: typeof fetch = vi.fn()) {
  const server = createServer(createApiHandler({ ...loadConfig({}), apiKey: key }, { fetcher }));
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('No test address');
  return `http://127.0.0.1:${address.port}`;
}
const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jJ1kAAAAASUVORK5CYII=';
const photo = { id: 'top', side: 'top', dataUrl: png };

describe('local API integration', () => {
  it('reports configuration without revealing the server key', async () => {
    const url = await start('secret-only-on-server');
    const response = await fetch(`${url}/api/status`);
    const data = await response.json();
    expect(data.vision.configured).toBe(true);
    expect(JSON.stringify(data)).not.toContain('secret-only-on-server');
    expect(response.headers.get('cache-control')).toBe('no-store');
  });
  it('returns an explicit configuration error instead of fixture analysis', async () => {
    const url = await start();
    const response = await fetch(`${url}/api/analyze`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ images: [photo] }) });
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ error: { code: 'vision_not_configured' } });
  });
  it('validates image bytes before contacting the provider', async () => {
    const fetcher = vi.fn();
    const url = await start('configured', fetcher);
    const dataUrl = 'data:image/png;base64,YWJjZA==';
    const response = await fetch(`${url}/api/analyze`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ images: [{ ...photo, dataUrl }] }) });
    expect(response.status).toBe(400);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('enforces the advertised two-photo server limit', async () => {
    const fetcher = vi.fn();
    const url = await start('configured', fetcher);
    const images = [photo, { ...photo, id: 'bottom', side: 'bottom' }, { ...photo, id: 'detail', side: 'detail' }];
    const response = await fetch(`${url}/api/analyze`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ images }) });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: { code: 'too_many_images' } });
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('links validated photo observations to a session without exposing source bytes', async () => {
    const observations = { summary: 'The components are not clear in the photo.', components: [], connections: [], findings: [], unknowns: ['A clearer photo is needed.'] };
    const fetcher = vi.fn(async () => Response.json({ status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(observations) }] }] }));
    const url = await start('configured', fetcher as typeof fetch);
    const response = await fetch(`${url}/api/analyze`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ images: [photo] }) });
    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data.id).toBeTruthy();
    expect(data.vision.observations).toEqual(observations);
    expect(data.physics.status).toBe('not_configured');
    expect(JSON.stringify(data)).not.toContain(png);
    expect(data.images[0].sha256).toHaveLength(64);
  });
  it('rejects foreign browser origins before consuming paid API requests', async () => {
    const fetcher = vi.fn();
    const url = await start('configured', fetcher);
    const response = await fetch(`${url}/api/analyze`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://unrelated.example' }, body: JSON.stringify({ images: [photo] }) });
    expect(response.status).toBe(403);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('reserves only two provider slots when uploads finish concurrently', async () => {
    const pending: Array<(value: Response) => void> = [];
    const fetcher = vi.fn(() => new Promise<Response>((resolve) => pending.push(resolve)));
    const url = await start('configured', fetcher as typeof fetch);
    const requests = Array.from({ length: 3 }, () => fetch(`${url}/api/analyze`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ images: [photo] }) }));
    await vi.waitFor(() => expect(fetcher).toHaveBeenCalledTimes(2));
    const firstFinished = await Promise.race(requests);
    expect(firstFinished.status).toBe(429);
    const observations = { summary: 'Test image only.', components: [], connections: [], findings: [], unknowns: [] };
    for (const resolve of pending) resolve(Response.json({ output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(observations) }] }] }));
    const responses = await Promise.all(requests);
    expect(responses.map((response) => response.status).sort()).toEqual([200, 200, 429]);
  });
});
