import { describe, expect, it, vi } from 'vitest';
import { analyzeVision } from './vision.ts';
import { inspectImage } from './images.ts';
import { loadConfig } from './config.ts';

const image = {
  id: 'top', side: 'top' as const,
  dataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jJ1kAAAAASUVORK5CYII=',
};
const observations = {
  summary: 'One test photo is not enough to reach a conclusion.',
  components: [{ id: 'c1', imageId: 'top', kind: 'capacitor', designator: null, marking: null, valueText: null, bounds: { x: 0.2, y: 0.2, width: 0.2, height: 0.2 }, confidence: 'low', evidence: 'The component housing looks like a capacitor.', functionHypothesis: null, operationExplanation: null }],
  connections: [], findings: [], unknowns: ['The back is not visible.'],
};
const config = { ...loadConfig({}), apiKey: 'unit-test-key' };

describe('vision adapter', () => {
  it('keeps the secret server-side and sends images with a strict schema and store false', async () => {
    const mock = vi.fn(async () => new Response(JSON.stringify({ status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(observations) }] }] }), { status: 200 }));
    const result = await analyzeVision({ images: [image] }, config, mock as typeof fetch);
    const call = mock.mock.calls[0] as unknown as [string, RequestInit];
    const body = JSON.parse(call[1].body as string);
    expect(body.store).toBe(false);
    expect(body.text.format.strict).toBe(true);
    expect(body.input[0].content[1].image_url).toBe(image.dataUrl);
    expect((call[1].headers as Record<string, string>).Authorization).toBe('Bearer unit-test-key');
    expect(JSON.stringify(result)).not.toContain('unit-test-key');
    expect(result.components[0].valueText).toBeNull();
  });

  it('rejects model output referring to a photo that was never supplied', async () => {
    const bad = structuredClone(observations);
    bad.components[0].imageId = 'invented-photo';
    const mock = vi.fn(async () => new Response(JSON.stringify({ output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(bad) }] }] })));
    await expect(analyzeVision({ images: [image] }, config, mock as typeof fetch)).rejects.toMatchObject({ code: 'vision_invalid_observations' });
  });

  it('does not fabricate results when the model refuses or stops early', async () => {
    const refusal = vi.fn(async () => new Response(JSON.stringify({ output: [{ type: 'message', content: [{ type: 'refusal' }] }] })));
    await expect(analyzeVision({ images: [image] }, config, refusal as typeof fetch)).rejects.toMatchObject({ code: 'vision_refused' });
    const incomplete = vi.fn(async () => new Response(JSON.stringify({ status: 'incomplete', output: [] })));
    await expect(analyzeVision({ images: [image] }, config, incomplete as typeof fetch)).rejects.toMatchObject({ code: 'vision_incomplete' });
  });

  it('sanitizes upstream failures without returning provider response bodies', async () => {
    const mock = vi.fn(async () => new Response('sensitive upstream context unit-test-key', { status: 401 }));
    await expect(analyzeVision({ images: [image] }, config, mock as typeof fetch)).rejects.toMatchObject({ code: 'vision_credentials' });
  });
  it('normalizes malformed provider envelopes as upstream failures', async () => {
    for (const payload of [{ output: {} }, { output: [null] }, { output: [{ type: 'message', content: {} }] }, { output: [{ type: 'message', content: [{ type: 'output_text', text: {} }] }] }]) {
      const mock = vi.fn(async () => Response.json(payload));
      await expect(analyzeVision({ images: [image] }, config, mock as typeof fetch)).rejects.toMatchObject({ status: 502, code: 'vision_invalid_response' });
    }
  });

  it('does not contact an upstream when no API key is configured', async () => {
    const mock = vi.fn();
    await expect(analyzeVision({ images: [image] }, { ...config, apiKey: '' }, mock)).rejects.toMatchObject({ code: 'vision_not_configured' });
    expect(mock).not.toHaveBeenCalled();
  });
});

describe('image boundary', () => {
  it('reads actual file metadata without returning image bytes', () => {
    const metadata = inspectImage(image);
    expect(metadata.width).toBe(1);
    expect(metadata.height).toBe(1);
    expect(metadata.sha256).toHaveLength(64);
    expect(metadata).not.toHaveProperty('dataUrl');
  });
  it('rejects a MIME label that disagrees with the file signature', () => {
    expect(() => inspectImage({ ...image, dataUrl: image.dataUrl.replace('image/png', 'image/jpeg') })).toThrow('The file format');
  });
  it('rejects malformed base64 and oversized files before upstream requests', () => {
    expect(() => inspectImage({ ...image, dataUrl: 'data:image/png;base64,not a photo' })).toThrow();
    const dataUrl = `data:image/png;base64,${Buffer.alloc(5 * 1024 * 1024 + 1).toString('base64')}`;
    expect(() => inspectImage({ ...image, dataUrl })).toThrow('5 MB');
  });
});
