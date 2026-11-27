import { describe, expect, it } from 'vitest';
import { assessPhysicsReadiness, evaluatePhysicsReadiness, pendingPhysicsAssessment } from './physics.ts';
import type { PhysicsInput, PhysicsModelDescriptor } from './model.ts';

const model: PhysicsModelDescriptor = { id: 'buck-fixture-pinn', version: '1.0', supportedFamilies: ['buck'] };
function completeInput(): PhysicsInput {
  return { family: 'buck', topology: { netlist: 'R1 VIN VOUT 10', verified: true, evidence: ['Reviewed CAD'] }, parameters: [{ componentId: 'r1', name: 'R', value: 10, unit: 'ohm', evidence: 'Measured' }], operatingConditions: { supplyVoltageV: 12, loadCurrentA: 0, switchingFrequencyHz: 100000 } };
}

describe('physics readiness gate', () => {
  it('never converts vision-only data into a completed prediction', () => {
    const assessment = pendingPhysicsAssessment();
    expect(assessment.status).toBe('not_configured');
    if (assessment.status !== 'completed') expect(assessment.missingInputs).toContain('verified_topology_with_evidence');
    expect('predictions' in assessment).toBe(false);
  });
  it('requires verified topology and evidence, not just a guessed netlist', () => {
    const input = completeInput(); input.topology!.verified = false;
    expect(assessPhysicsReadiness(input, model).missingInputs).toContain('verified_topology_with_evidence');
    input.topology!.verified = true; input.topology!.evidence = [];
    expect(assessPhysicsReadiness(input, model).ready).toBe(false);
  });
  it('requires switching conditions for buck models and rejects unsupported family transfer', () => {
    const input = completeInput(); input.operatingConditions.switchingFrequencyHz = 0;
    expect(assessPhysicsReadiness(input, model).missingInputs).toContain('positive_switching_frequency');
    input.family = 'rc';
    expect(assessPhysicsReadiness(input, model).missingInputs).toContain('model_support_for_circuit_family');
  });
  it('accepts a zero-current load condition and still waits for real inference', () => {
    const input = completeInput();
    expect(assessPhysicsReadiness(input, model).ready).toBe(true);
    expect(pendingPhysicsAssessment(input, model).status).toBe('needs_inputs');
  });
  it('does not equate a configured URL with validated model metadata', () => {
    const assessment = evaluatePhysicsReadiness(completeInput(), true);
    expect(assessment.status).toBe('needs_inputs');
    if (assessment.status !== 'completed') expect(assessment.missingInputs).toContain('verified_pinn_model_metadata_and_domain');
  });
});
