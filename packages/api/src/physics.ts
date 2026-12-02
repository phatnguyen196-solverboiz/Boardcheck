import { parsePhysicsModelDescriptor, parsePhysicsAssessment, pendingPhysicsAssessment, assessPhysicsReadiness } from '../../core/src/index.ts';
import type { PhysicsAssessment, PhysicsInput } from '../../core/src/index.ts';
import { ApiError } from './errors.ts';

export async function predictPhysics(
  input: PhysicsInput,
  componentIds: string[],
  serviceUrl: string | null,
  fetcher: typeof fetch = fetch,
): Promise<PhysicsAssessment> {
  if (!serviceUrl) return pendingPhysicsAssessment(input);
  try {
    const metadata = await fetcher(`${serviceUrl}/model`, { signal: AbortSignal.timeout(10_000) });
    if (!metadata.ok) throw new Error('model metadata unavailable');
    const model = parsePhysicsModelDescriptor(await metadata.json());
    if (!assessPhysicsReadiness(input, model).ready) return pendingPhysicsAssessment(input, model);
    const response = await fetcher(`${serviceUrl}/predict`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input, componentIds }), signal: AbortSignal.timeout(60_000),
    });
    if (!response.ok) throw new Error('prediction unavailable');
    const result = parsePhysicsAssessment(await response.json(), componentIds);
    if (result.status === 'completed' && (result.model.id !== model.id || result.model.version !== model.version)) {
      throw new Error('model identity mismatch');
    }
    return result;
  } catch {
    throw new ApiError(502, 'physics_unavailable', 'The PINN service did not return valid results and model information. No physics predictions are shown.');
  }
}
