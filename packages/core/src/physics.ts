import type { PhysicsAssessment, PhysicsInput, PhysicsModelDescriptor, PhysicsReadiness } from './model.ts';
import { parsePhysicsInput } from './validation.ts';

/** Minimum transport-level prerequisites, not scientific adequacy of a model. */
export function assessPhysicsReadiness(input: PhysicsInput | null, model: PhysicsModelDescriptor | null = null): PhysicsReadiness {
  const missingInputs: string[] = [];
  if (!input || input.family === 'unknown') missingInputs.push('supported_circuit_family');
  if (!input?.topology?.verified || !input.topology.netlist.trim() || input.topology.evidence.length === 0) missingInputs.push('verified_topology_with_evidence');
  if (!input || input.parameters.length === 0) missingInputs.push('component_parameters_with_evidence');
  if (!input || input.operatingConditions.supplyVoltageV === null) missingInputs.push('supply_voltage');
  if (!input || input.operatingConditions.loadCurrentA === null) missingInputs.push('load_condition');
  if (input?.family === 'buck' && !(input.operatingConditions.switchingFrequencyHz !== null && input.operatingConditions.switchingFrequencyHz > 0)) missingInputs.push('positive_switching_frequency');
  const modelConfigured = !!model?.id.trim() && !!model.version.trim() && model.supportedFamilies.length > 0;
  if (!modelConfigured) missingInputs.push('configured_pinn_model');
  else if (model && input && input.family !== 'unknown' && !model.supportedFamilies.includes(input.family)) missingInputs.push('model_support_for_circuit_family');
  return { ready: missingInputs.length === 0, modelConfigured, missingInputs };
}

/** Never generates predictions; actual inference is owned by the model service. */
export function pendingPhysicsAssessment(input: PhysicsInput | null = null, model: PhysicsModelDescriptor | null = null): PhysicsAssessment {
  const readiness = assessPhysicsReadiness(input, model);
  return {
    status: readiness.modelConfigured ? 'needs_inputs' : 'not_configured', missingInputs: readiness.missingInputs,
    message: readiness.ready
      ? 'Inputs are present. The PINN service must validate its model-specific prerequisites and run inference before predictions are available.'
      : 'PINN predictions require a configured model and verified physical inputs. Photo observations alone do not confirm faults or noise levels.',
  };
}

/** Server convenience gate: an endpoint URL does not identify or validate a trained model. */
export function evaluatePhysicsReadiness(value: unknown, configured: boolean): PhysicsAssessment {
  const input = value === null || value === undefined ? null : parsePhysicsInput(value);
  const missingInputs = assessPhysicsReadiness(input).missingInputs.filter(key => key !== 'configured_pinn_model');
  if (!configured) missingInputs.push('configured_pinn_service');
  missingInputs.push('verified_pinn_model_metadata_and_domain');
  return {
    status: configured ? 'needs_inputs' : 'not_configured', missingInputs,
    message: configured
      ? 'A service endpoint is configured. Its model identity, version, supported domain, and required physical inputs must be validated before inference.'
      : 'No PINN service is configured. Vision observations are not physical fault or noise predictions.',
  };
}
