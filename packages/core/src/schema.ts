const string = { type: 'string', minLength: 1, maxLength: 4000 } as const;
const nullableString = { type: ['string', 'null'], maxLength: 500 } as const;
const confidence = { type: 'string', enum: ['low', 'medium', 'high'] } as const;
const bounds = {
  type: 'object', additionalProperties: false,
  properties: {
    x: { type: 'number', minimum: 0, maximum: 1 },
    y: { type: 'number', minimum: 0, maximum: 1 },
    width: { type: 'number', minimum: 0, maximum: 1 },
    height: { type: 'number', minimum: 0, maximum: 1 },
  },
  required: ['x', 'y', 'width', 'height'],
} as const;

/** Strict structured-output schema. Reference and geometry checks run after parsing. */
export const visionObservationsJsonSchema = {
  type: 'object', additionalProperties: false,
  properties: {
    summary: string,
    components: {
      type: 'array', maxItems: 300,
      items: {
        type: 'object', additionalProperties: false,
        properties: {
          id: string, imageId: string,
          kind: { type: 'string', enum: ['resistor', 'capacitor', 'inductor', 'diode', 'transistor', 'ic', 'connector', 'testpoint', 'unknown'] },
          designator: nullableString, marking: nullableString, valueText: nullableString,
          bounds, confidence, evidence: string,
          functionHypothesis: nullableString, operationExplanation: nullableString,
        },
        required: ['id', 'imageId', 'kind', 'designator', 'marking', 'valueText', 'bounds', 'confidence', 'evidence', 'functionHypothesis', 'operationExplanation'],
      },
    },
    connections: {
      type: 'array', maxItems: 600,
      items: {
        type: 'object', additionalProperties: false,
        properties: {
          id: string, fromComponentId: string, toComponentId: string,
          status: { type: 'string', enum: ['observed', 'inferred', 'unknown'] },
          confidence, evidence: string,
        },
        required: ['id', 'fromComponentId', 'toComponentId', 'status', 'confidence', 'evidence'],
      },
    },
    findings: {
      type: 'array', maxItems: 100,
      items: {
        type: 'object', additionalProperties: false,
        properties: {
          id: string, imageId: string, bounds,
          category: { type: 'string', enum: ['discoloration', 'corrosion', 'solder_issue', 'uncertain'] },
          description: string, confidence, evidence: string,
        },
        required: ['id', 'imageId', 'bounds', 'category', 'description', 'confidence', 'evidence'],
      },
    },
    unknowns: { type: 'array', maxItems: 100, items: string },
  },
  required: ['summary', 'components', 'connections', 'findings', 'unknowns'],
} as const;
