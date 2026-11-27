import { describe, expect, it } from 'vitest';
import { parseAnalyzeRequest, parsePhysicsAssessment, parsePhysicsInput, parsePhysicsModelDescriptor, parseVisionObservations, ValidationError } from './validation.ts';
import type { PhysicsInput, VisionObservations } from './model.ts';
import { visionObservationsJsonSchema } from './schema.ts';

function observations(): VisionObservations {
  return {
    summary: 'A partially visible board; hidden routing is unknown.',
    components: [
      { id: 'r1', imageId: 'front', kind: 'resistor', designator: 'R1', marking: '103', valueText: '10k', bounds: { x: 0.1, y: 0.1, width: 0.2, height: 0.1 }, confidence: 'high', evidence: 'Visible R1 silkscreen and 103 marking.', functionHypothesis: 'May limit current into C1.', operationExplanation: null },
      { id: 'c1', imageId: 'front', kind: 'capacitor', designator: null, marking: null, valueText: null, bounds: { x: 0.5, y: 0.5, width: 0.2, height: 0.2 }, confidence: 'low', evidence: 'Two terminal package; no readable value.', functionHypothesis: null, operationExplanation: null },
    ],
    connections: [{ id: 'trace1', fromComponentId: 'r1', toComponentId: 'c1', status: 'inferred', confidence: 'low', evidence: 'Partial copper route; region under resistor obscured.' }],
    findings: [{ id: 'finding1', imageId: 'front', bounds: { x: 0.8, y: 0.8, width: 0.1, height: 0.1 }, category: 'uncertain', description: 'Dark area may be shadow.', confidence: 'low', evidence: 'Single lighting angle.' }],
    unknowns: ['Capacitance and internal layers are unknown.'],
  };
}

function physicsInput(): PhysicsInput {
  return { family: 'buck', topology: { netlist: 'R1 VIN VOUT 100', verified: true, evidence: ['CAD revision B reviewed by technician'] }, parameters: [{ componentId: 'r1', name: 'resistance', value: 100, unit: 'ohm', evidence: 'Measured with board unpowered' }], operatingConditions: { supplyVoltageV: 12, loadCurrentA: 1, switchingFrequencyHz: 500000 } };
}

describe('photo input contract', () => {
  it('keeps the image ID and side for downstream evidence linkage', () => {
    const input = { images: [{ id: 'front', side: 'top', dataUrl: 'data:image/png;base64,AAAA' }] };
    expect(parseAnalyzeRequest(input)).toEqual(input);
  });
  it('rejects no images, duplicate source IDs, unsupported formats and unexpected data', () => {
    expect(() => parseAnalyzeRequest({ images: [] })).toThrow(ValidationError);
    const image = { id: 'front', side: 'top', dataUrl: 'data:image/png;base64,AAAA' };
    expect(() => parseAnalyzeRequest({ images: [image, image] })).toThrow('duplicate ID');
    expect(() => parseAnalyzeRequest({ images: [{ ...image, dataUrl: 'data:image/svg+xml;base64,AAAA' }] })).toThrow('PNG, JPEG, or WebP');
    expect(() => parseAnalyzeRequest({ images: [image], apiKey: 'not-accepted' })).toThrow('unexpected field');
  });
});

describe('vision evidence graph validation', () => {
  it('preserves nullable uncertainty and inferred connections', () => {
    const result = parseVisionObservations(observations(), ['front']);
    expect(result.components[1].valueText).toBeNull();
    expect(result.components[1].functionHypothesis).toBeNull();
    expect(result.connections[0].status).toBe('inferred');
  });
  it('accepts zero components when the photo is unreadable', () => {
    expect(parseVisionObservations({ summary: 'Image unreadable', components: [], connections: [], findings: [], unknowns: ['Focus is inadequate'] }, ['front']).components).toEqual([]);
  });
  it('rejects links to components and photos absent from the request', () => {
    const result = observations();
    result.connections[0].toComponentId = 'hallucinated-component';
    expect(() => parseVisionObservations(result, ['front'])).toThrow('unknown component');
    result.connections = [];
    result.components[0].imageId = 'missing-back';
    expect(() => parseVisionObservations(result, ['front'])).toThrow('unknown image');
  });
  it('rejects globally duplicate IDs and unsupported confirmed connection status', () => {
    const result = observations();
    result.findings[0].id = result.components[0].id;
    expect(() => parseVisionObservations(result, ['front'])).toThrow('duplicate ID');
    const invalid = observations() as unknown as { connections: { status: string }[] };
    invalid.connections[0].status = 'confirmed';
    expect(() => parseVisionObservations(invalid, ['front'])).toThrow('expected one of');
  });
  it.each([
    { x: 0.95, y: 0.1, width: 0.1, height: 0.1 },
    { x: 0.1, y: -0.1, width: 0.1, height: 0.1 },
    { x: 0.1, y: 0.1, width: 0, height: 0.1 },
    { x: Number.NaN, y: 0.1, width: 0.1, height: 0.1 },
    { x: 0.1, y: 0.1, width: Number.POSITIVE_INFINITY, height: 0.1 },
  ])('rejects invalid or non-finite bounding boxes %#', bounds => {
    const result = observations(); result.components[0].bounds = bounds;
    expect(() => parseVisionObservations(result, ['front'])).toThrow(ValidationError);
  });
  it('rejects hidden extra claims and omitted required nullable fields', () => {
    const extra = { ...observations(), physicalFaultConfirmed: true };
    expect(() => parseVisionObservations(extra, ['front'])).toThrow('unexpected field');
    const result = observations();
    delete (result.components[0] as Partial<typeof result.components[0]>).operationExplanation;
    expect(() => parseVisionObservations(result, ['front'])).toThrow('required field missing');
  });
  it('keeps structured output objects strict and all nullable fields required', () => {
    const componentSchema = visionObservationsJsonSchema.properties.components.items;
    expect(componentSchema.additionalProperties).toBe(false);
    expect(componentSchema.required).toContain('functionHypothesis');
    expect(componentSchema.required).toContain('operationExplanation');
  });
});

describe('physical model contracts', () => {
  it('parses finite physical inputs and keeps verification separate from evidence', () => {
    expect(parsePhysicsInput(physicsInput(), ['r1'])).toEqual(physicsInput());
  });
  it('rejects non-finite values, missing references and duplicate parameters', () => {
    const input = physicsInput(); input.parameters[0].value = Number.NaN;
    expect(() => parsePhysicsInput(input)).toThrow('finite number');
    expect(() => parsePhysicsInput(physicsInput(), [])).toThrow('unknown component');
    const repeated = physicsInput(); repeated.parameters.push({ ...repeated.parameters[0] });
    expect(() => parsePhysicsInput(repeated)).toThrow('duplicate component parameter');
  });
  it('requires explicit model identity, version and supported families', () => {
    expect(parsePhysicsModelDescriptor({ id: 'buck-v1', version: '2026.1', supportedFamilies: ['buck'] })).toEqual({ id: 'buck-v1', version: '2026.1', supportedFamilies: ['buck'] });
    expect(() => parsePhysicsModelDescriptor({ id: 'buck-v1', version: '', supportedFamilies: ['buck'] })).toThrow('non-empty');
    expect(() => parsePhysicsModelDescriptor({ id: 'buck-v1', version: '1', supportedFamilies: ['unknown'] })).toThrow('expected one of');
  });
  it('rejects completed predictions without evidence, model metadata or limitations', () => {
    const completed = { status: 'completed', model: { id: 'buck-v1', version: '1' }, predictions: [{ id: 'p1', type: 'fault', targetComponentIds: ['r1'], explanation: 'Residual suggests parameter drift.', evidence: ['Measured transient differs from calibrated model.'], confidence: 'low' }], limitations: ['Only buck fixture revision B supported.'] };
    expect(parsePhysicsAssessment(completed, ['r1']).status).toBe('completed');
    expect(() => parsePhysicsAssessment(completed, ['c1'])).toThrow('unknown target component');
    expect(() => parsePhysicsAssessment({ ...completed, model: { id: 'buck-v1' } }, ['r1'])).toThrow('required field missing');
    expect(() => parsePhysicsAssessment({ ...completed, predictions: [{ ...completed.predictions[0], evidence: [] }] }, ['r1'])).toThrow('supporting evidence');
    expect(() => parsePhysicsAssessment({ ...completed, limitations: [] }, ['r1'])).toThrow('model limitations');
  });
});
