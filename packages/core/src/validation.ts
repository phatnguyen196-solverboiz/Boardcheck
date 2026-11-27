import type {
  AnalyzeRequest, ComponentObservation, ConnectionObservation, NormalizedBounds,
  PhysicsAssessment, PhysicsInput, PhysicsModelDescriptor, PhysicsPrediction, VisualFinding, VisionObservations,
} from './model.ts';

export class ValidationError extends Error {
  readonly path: string;
  constructor(path: string, message: string) {
    super(`${path}: ${message}`);
    this.path = path;
    this.name = 'ValidationError';
  }
}

type RecordValue = Record<string, unknown>;

function object(value: unknown, path: string, keys: readonly string[]): RecordValue {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new ValidationError(path, 'expected an object');
  const record = value as RecordValue;
  for (const key of keys) {
    if (!Object.hasOwn(record, key)) throw new ValidationError(`${path}.${key}`, 'required field missing');
  }
  for (const key of Object.keys(record)) {
    if (!keys.includes(key)) throw new ValidationError(`${path}.${key}`, 'unexpected field');
  }
  return record;
}

function text(value: unknown, path: string, max = 4000): string {
  if (typeof value !== 'string' || !value.trim() || value.length > max) throw new ValidationError(path, `expected non-empty text of at most ${max} characters`);
  return value;
}

function nullableText(value: unknown, path: string): string | null {
  if (value === null) return null;
  if (typeof value !== 'string' || value.length > 500) throw new ValidationError(path, 'expected text or null');
  return value;
}

function oneOf<T extends string>(value: unknown, path: string, choices: readonly T[]): T {
  if (typeof value !== 'string' || !choices.includes(value as T)) throw new ValidationError(path, `expected one of ${choices.join(', ')}`);
  return value as T;
}

function list(value: unknown, path: string, max: number): unknown[] {
  if (!Array.isArray(value) || value.length > max) throw new ValidationError(path, `expected an array of at most ${max} items`);
  return value;
}

function finite(value: unknown, path: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new ValidationError(path, 'expected a finite number');
  return value;
}

function parseBounds(value: unknown, path: string): NormalizedBounds {
  const b = object(value, path, ['x', 'y', 'width', 'height']);
  const x = finite(b.x, `${path}.x`), y = finite(b.y, `${path}.y`);
  const width = finite(b.width, `${path}.width`), height = finite(b.height, `${path}.height`);
  if (x < 0 || y < 0 || width <= 0 || height <= 0 || x + width > 1 + 1e-9 || y + height > 1 + 1e-9) throw new ValidationError(path, 'box must lie within normalized image coordinates');
  return { x, y, width, height };
}

function uniqueId(value: unknown, path: string, seen: Set<string>): string {
  const id = text(value, path, 100);
  if (seen.has(id)) throw new ValidationError(path, `duplicate ID ${id}`);
  seen.add(id);
  return id;
}

function imageReference(value: unknown, path: string, imageIds: ReadonlySet<string>): string {
  const id = text(value, path, 100);
  if (!imageIds.has(id)) throw new ValidationError(path, `unknown image ${id}`);
  return id;
}

export function parseAnalyzeRequest(value: unknown): AnalyzeRequest {
  const request = object(value, 'request', ['images']);
  const photos = list(request.images, 'request.images', 4);
  if (photos.length === 0) throw new ValidationError('request.images', 'at least one image is required');
  const ids = new Set<string>();
  return {
    images: photos.map((value, index) => {
      const path = `request.images[${index}]`;
      const photo = object(value, path, ['id', 'side', 'dataUrl']);
      const dataUrl = text(photo.dataUrl, `${path}.dataUrl`, 8_000_000);
      if (!/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(dataUrl)) throw new ValidationError(`${path}.dataUrl`, 'expected a PNG, JPEG, or WebP base64 data URL');
      return { id: uniqueId(photo.id, `${path}.id`, ids), side: oneOf(photo.side, `${path}.side`, ['top', 'bottom', 'detail']), dataUrl };
    }),
  };
}

export function parseVisionObservations(value: unknown, knownImageIds: readonly string[]): VisionObservations {
  if (knownImageIds.length === 0 || new Set(knownImageIds).size !== knownImageIds.length) throw new ValidationError('imageIds', 'expected non-empty, unique source image IDs');
  const result = object(value, 'observations', ['summary', 'components', 'connections', 'findings', 'unknowns']);
  const imageIds = new Set(knownImageIds), ids = new Set<string>();
  const components: ComponentObservation[] = list(result.components, 'observations.components', 300).map((value, index) => {
    const path = `observations.components[${index}]`;
    const c = object(value, path, ['id', 'imageId', 'kind', 'designator', 'marking', 'valueText', 'bounds', 'confidence', 'evidence', 'functionHypothesis', 'operationExplanation']);
    return {
      id: uniqueId(c.id, `${path}.id`, ids), imageId: imageReference(c.imageId, `${path}.imageId`, imageIds),
      kind: oneOf(c.kind, `${path}.kind`, ['resistor', 'capacitor', 'inductor', 'diode', 'transistor', 'ic', 'connector', 'testpoint', 'unknown']),
      designator: nullableText(c.designator, `${path}.designator`), marking: nullableText(c.marking, `${path}.marking`), valueText: nullableText(c.valueText, `${path}.valueText`),
      bounds: parseBounds(c.bounds, `${path}.bounds`), confidence: oneOf(c.confidence, `${path}.confidence`, ['low', 'medium', 'high']), evidence: text(c.evidence, `${path}.evidence`),
      functionHypothesis: nullableText(c.functionHypothesis, `${path}.functionHypothesis`), operationExplanation: nullableText(c.operationExplanation, `${path}.operationExplanation`),
    };
  });
  const componentIds = new Set(components.map(c => c.id));
  const connections: ConnectionObservation[] = list(result.connections, 'observations.connections', 600).map((value, index) => {
    const path = `observations.connections[${index}]`;
    const c = object(value, path, ['id', 'fromComponentId', 'toComponentId', 'status', 'confidence', 'evidence']);
    const fromComponentId = text(c.fromComponentId, `${path}.fromComponentId`, 100), toComponentId = text(c.toComponentId, `${path}.toComponentId`, 100);
    if (!componentIds.has(fromComponentId) || !componentIds.has(toComponentId)) throw new ValidationError(path, 'connection references an unknown component');
    if (fromComponentId === toComponentId) throw new ValidationError(path, 'self connections are not supported');
    return {
      id: uniqueId(c.id, `${path}.id`, ids), fromComponentId, toComponentId,
      status: oneOf(c.status, `${path}.status`, ['observed', 'inferred', 'unknown']), confidence: oneOf(c.confidence, `${path}.confidence`, ['low', 'medium', 'high']), evidence: text(c.evidence, `${path}.evidence`),
    };
  });
  const findings: VisualFinding[] = list(result.findings, 'observations.findings', 100).map((value, index) => {
    const path = `observations.findings[${index}]`;
    const f = object(value, path, ['id', 'imageId', 'bounds', 'category', 'description', 'confidence', 'evidence']);
    return {
      id: uniqueId(f.id, `${path}.id`, ids), imageId: imageReference(f.imageId, `${path}.imageId`, imageIds), bounds: parseBounds(f.bounds, `${path}.bounds`),
      category: oneOf(f.category, `${path}.category`, ['discoloration', 'corrosion', 'solder_issue', 'uncertain']), description: text(f.description, `${path}.description`),
      confidence: oneOf(f.confidence, `${path}.confidence`, ['low', 'medium', 'high']), evidence: text(f.evidence, `${path}.evidence`),
    };
  });
  return { summary: text(result.summary, 'observations.summary'), components, connections, findings, unknowns: list(result.unknowns, 'observations.unknowns', 100).map((v, i) => text(v, `observations.unknowns[${i}]`)) };
}

export function parsePhysicsInput(value: unknown, componentIds?: readonly string[]): PhysicsInput {
  const input = object(value, 'physics', ['family', 'topology', 'parameters', 'operatingConditions']);
  const family = oneOf(input.family, 'physics.family', ['rc', 'buck', 'analog_filter', 'unknown']);
  let topology: PhysicsInput['topology'] = null;
  if (input.topology !== null) {
    const t = object(input.topology, 'physics.topology', ['netlist', 'verified', 'evidence']);
    if (typeof t.verified !== 'boolean') throw new ValidationError('physics.topology.verified', 'expected boolean');
    topology = { netlist: text(t.netlist, 'physics.topology.netlist', 100_000), verified: t.verified, evidence: list(t.evidence, 'physics.topology.evidence', 100).map((v, i) => text(v, `physics.topology.evidence[${i}]`)) };
  }
  const seenParameters = new Set<string>();
  const parameters = list(input.parameters, 'physics.parameters', 1000).map((value, index) => {
    const path = `physics.parameters[${index}]`;
    const p = object(value, path, ['componentId', 'name', 'value', 'unit', 'evidence']);
    const componentId = text(p.componentId, `${path}.componentId`, 100);
    if (componentIds && !componentIds.includes(componentId)) throw new ValidationError(`${path}.componentId`, 'unknown component');
    const name = text(p.name, `${path}.name`, 100), key = JSON.stringify([componentId, name]);
    if (seenParameters.has(key)) throw new ValidationError(path, 'duplicate component parameter');
    seenParameters.add(key);
    return { componentId, name, value: finite(p.value, `${path}.value`), unit: text(p.unit, `${path}.unit`, 50), evidence: text(p.evidence, `${path}.evidence`) };
  });
  const o = object(input.operatingConditions, 'physics.operatingConditions', ['supplyVoltageV', 'loadCurrentA', 'switchingFrequencyHz']);
  function nonnegativeOrNull(value: unknown, key: string): number | null {
    if (value === null) return null;
    const n = finite(value, `physics.operatingConditions.${key}`);
    if (n < 0) throw new ValidationError(`physics.operatingConditions.${key}`, 'must be non-negative');
    return n;
  }
  return { family, topology, parameters, operatingConditions: {
    supplyVoltageV: nonnegativeOrNull(o.supplyVoltageV, 'supplyVoltageV'), loadCurrentA: nonnegativeOrNull(o.loadCurrentA, 'loadCurrentA'), switchingFrequencyHz: nonnegativeOrNull(o.switchingFrequencyHz, 'switchingFrequencyHz'),
  } };
}

export function parsePhysicsModelDescriptor(value: unknown): PhysicsModelDescriptor {
  const model = object(value, 'model', ['id', 'version', 'supportedFamilies']);
  const supportedFamilies = list(model.supportedFamilies, 'model.supportedFamilies', 3).map((v, i) => oneOf(v, `model.supportedFamilies[${i}]`, ['rc', 'buck', 'analog_filter'] as const));
  if (supportedFamilies.length === 0 || new Set(supportedFamilies).size !== supportedFamilies.length) throw new ValidationError('model.supportedFamilies', 'expected a non-empty list of unique supported families');
  return { id: text(model.id, 'model.id', 100), version: text(model.version, 'model.version', 100), supportedFamilies };
}

export function parsePhysicsAssessment(value: unknown, componentIds?: readonly string[]): PhysicsAssessment {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new ValidationError('assessment', 'expected an object');
  const status = oneOf((value as RecordValue).status, 'assessment.status', ['not_configured', 'needs_inputs', 'completed']);
  if (status !== 'completed') {
    const assessment = object(value, 'assessment', ['status', 'missingInputs', 'message']);
    return { status, missingInputs: list(assessment.missingInputs, 'assessment.missingInputs', 100).map((v, i) => text(v, `assessment.missingInputs[${i}]`)), message: text(assessment.message, 'assessment.message') };
  }
  const assessment = object(value, 'assessment', ['status', 'model', 'predictions', 'limitations']);
  const model = object(assessment.model, 'assessment.model', ['id', 'version']);
  const seen = new Set<string>();
  const predictions: PhysicsPrediction[] = list(assessment.predictions, 'assessment.predictions', 100).map((value, index) => {
    const path = `assessment.predictions[${index}]`;
    const p = object(value, path, ['id', 'type', 'targetComponentIds', 'explanation', 'evidence', 'confidence']);
    const targetComponentIds = list(p.targetComponentIds, `${path}.targetComponentIds`, 300).map((v, i) => text(v, `${path}.targetComponentIds[${i}]`, 100));
    if (new Set(targetComponentIds).size !== targetComponentIds.length) throw new ValidationError(`${path}.targetComponentIds`, 'duplicate target component');
    if (componentIds && targetComponentIds.some(id => !componentIds.includes(id))) throw new ValidationError(`${path}.targetComponentIds`, 'unknown target component');
    const evidence = list(p.evidence, `${path}.evidence`, 100).map((v, i) => text(v, `${path}.evidence[${i}]`));
    if (evidence.length === 0) throw new ValidationError(`${path}.evidence`, 'prediction requires supporting evidence');
    return { id: uniqueId(p.id, `${path}.id`, seen), type: oneOf(p.type, `${path}.type`, ['noise', 'fault']), targetComponentIds, explanation: text(p.explanation, `${path}.explanation`), evidence, confidence: oneOf(p.confidence, `${path}.confidence`, ['low', 'medium', 'high']) };
  });
  const limitations = list(assessment.limitations, 'assessment.limitations', 100).map((v, i) => text(v, `assessment.limitations[${i}]`));
  if (limitations.length === 0) throw new ValidationError('assessment.limitations', 'completed inference requires model limitations');
  return { status, model: { id: text(model.id, 'assessment.model.id', 100), version: text(model.version, 'assessment.model.version', 100) }, predictions, limitations };
}
