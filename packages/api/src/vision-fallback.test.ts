import { describe, expect, it, vi } from 'vitest';
import { loadConfig } from './config.ts';
import { configuredProviders, createVisionRouter } from './vision-fallback.ts';

const photo = { id: 'top', side: 'top' as const, dataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jJ1kAAAAASUVORK5CYII=' };
const observations = { summary: 'The board could not be identified.', components: [], connections: [], findings: [], unknowns: ['A clearer photo is needed.'] };

describe('free vision fallback', () => {
  it('tries configured free providers in order, reports the actual provider and never calls paid OpenAI by default', async () => {
    const config = loadConfig({ GEMINI_API_KEY: 'gemini-test', GROQ_API_KEY: 'groq-test', OPENROUTER_API_KEY: 'router-test', OPENAI_API_KEY: 'paid-test' });
    const fetcher = vi.fn(async (url: string) => url.includes('googleapis')
      ? new Response('{}', { status: 429 })
      : url.includes('groq.com') ? new Response('{}', { status: 429 })
      : Response.json({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(observations) } }] }));
    const result = await createVisionRouter(config, fetcher as typeof fetch)({ images: [photo] });
    expect(result).toMatchObject({ provider: 'openrouter', model: config.openrouterModel, observations });
    expect(fetcher.mock.calls.map((call) => call[0])).toEqual([
      expect.stringContaining('googleapis.com'), expect.stringContaining('groq.com'), expect.stringContaining('openrouter.ai'),
    ]);
    expect(JSON.stringify(result)).not.toContain('router-test');
  });

  it('skips a rate-limited provider for an hour and retries after cooldown', async () => {
    const config = loadConfig({ GEMINI_API_KEY: 'gemini-test', GROQ_API_KEY: 'groq-test' });
    let clock = 0;
    const fetcher = vi.fn(async (url: string) => url.includes('googleapis')
      ? new Response('{}', { status: 429 })
      : Response.json({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(observations) } }] }));
    const analyze = createVisionRouter(config, fetcher as typeof fetch, () => clock);
    await analyze({ images: [photo] });
    await analyze({ images: [photo] });
    expect(fetcher.mock.calls.filter((call) => call[0].includes('googleapis'))).toHaveLength(1);
    clock = 60 * 60_000;
    await analyze({ images: [photo] });
    expect(fetcher.mock.calls.filter((call) => call[0].includes('googleapis'))).toHaveLength(2);
  });

  it('keeps OpenAI disabled when free keys exist unless paid fallback is expressly enabled', () => {
    const config = loadConfig({ OPENAI_API_KEY: 'paid-test', GEMINI_API_KEY: 'gemini-test' });
    expect(configuredProviders(config).map((item) => item.provider)).toEqual(['gemini']);
    expect(configuredProviders({ ...config, allowOpenAiFallback: true }).map((item) => item.provider)).toEqual(['gemini', 'openai']);
    expect(configuredProviders(loadConfig({ OPENROUTER_API_KEY: 'router', OPENROUTER_MODEL: 'paid-model' }))).toEqual([]);
    expect(configuredProviders(loadConfig({ OPENAI_API_KEY: 'paid', OPENROUTER_API_KEY: 'router', OPENROUTER_MODEL: 'paid-model' }))).toEqual([]);
  });

  it('returns a quota error after every free provider is exhausted without touching OpenAI', async () => {
    const config = loadConfig({ GEMINI_API_KEY: 'g', GROQ_API_KEY: 'q', OPENROUTER_API_KEY: 'r', OPENAI_API_KEY: 'paid' });
    const fetcher = vi.fn(async () => new Response('{}', { status: 429 }));
    const analyze = createVisionRouter(config, fetcher as typeof fetch);
    await expect(analyze({ images: [photo] })).rejects.toMatchObject({ code: 'vision_rate_limited' });
    expect(fetcher).toHaveBeenCalledTimes(3);
    await expect(analyze({ images: [photo] })).rejects.toMatchObject({ code: 'vision_rate_limited' });
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it('sends image and strict schema to Gemini without returning upstream secrets', async () => {
    const config = loadConfig({ GEMINI_API_KEY: 'gemini-test' });
    const fetcher = vi.fn(async () => Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(observations) }] } }] }));
    const result = await createVisionRouter(config, fetcher as typeof fetch)({ images: [photo] });
    const [, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    const body = JSON.parse(init.body as string);
    expect(body.contents[0].parts[2].inlineData.data).toBe(photo.dataUrl.split(',')[1]);
    expect(body.generationConfig.responseJsonSchema.type).toBe('object');
    expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe('gemini-test');
    expect(result.provider).toBe('gemini');
  });
});
