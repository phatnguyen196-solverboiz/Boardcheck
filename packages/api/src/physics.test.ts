import { describe, expect, it, vi } from 'vitest';
import type { PhysicsInput } from '../../core/src/index.ts';
import { predictPhysics } from './physics.ts';

const input: PhysicsInput = {
  family: 'rc',
  topology: { netlist: 'V1 in 0 DC 5\nR1 in cap 1000\nC1 cap 0 10u', verified: true, evidence: ['Test-only circuit, not photo inference.'] },
  parameters: [{ componentId: 'c1', name: 'capacitance', value: 0.00001, unit: 'F', evidence: 'Test fixture input.' }],
  operatingConditions: { supplyVoltageV: 5, loadCurrentA: 0, switchingFrequencyHz: null },
};
const model = { id: 'test-only-model', version: 'test-v1', supportedFamilies: ['rc'] };
const completed = {
  status: 'completed', model: { id: model.id, version: model.version },
  predictions: [{ id: 'p1', type: 'fault', targetComponentIds: ['c1'], explanation: 'Mock response for adapter contract testing.', evidence: ['Unit test fixture only.'], confidence: 'low' }],
  limitations: ['Mock output does not validate a physical model.'],
};

describe('PINN service boundary', () => {
  it('does not claim physical predictions when there is no model service', async () => {
    const fetcher = vi.fn();
    expect(await predictPhysics(input, ['c1'], null, fetcher)).toMatchObject({ status: 'not_configured' });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('requests verified physical inputs before sending an inference request', async () => {
    const fetcher = vi.fn(async () => Response.json(model));
    const result = await predictPhysics({ ...input, topology: null }, ['c1'], 'http://pinn.test', fetcher as typeof fetch);
    expect(result).toMatchObject({ status: 'needs_inputs' });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('only returns predictions after the service supplies matching model metadata', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(Response.json(model)).mockResolvedValueOnce(Response.json(completed));
    expect(await predictPhysics(input, ['c1'], 'http://pinn.test', fetcher)).toEqual(completed);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('refuses unsupported families before inference', async () => {
    const fetcher = vi.fn(async () => Response.json({ ...model, supportedFamilies: ['buck'] }));
    expect(await predictPhysics(input, ['c1'], 'http://pinn.test', fetcher as typeof fetch)).toMatchObject({ status: 'needs_inputs' });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('rejects predictions for another model version or an invented component', async () => {
    for (const payload of [
      { ...completed, model: { ...completed.model, version: 'unregistered' } },
      { ...completed, predictions: [{ ...completed.predictions[0], targetComponentIds: ['not-in-this-photo'] }] },
    ]) {
      const fetcher = vi.fn().mockResolvedValueOnce(Response.json(model)).mockResolvedValueOnce(Response.json(payload));
      await expect(predictPhysics(input, ['c1'], 'http://pinn.test', fetcher)).rejects.toMatchObject({ code: 'physics_unavailable' });
    }
  });
});
