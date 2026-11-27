/** Image-first contract v0.1. Bounding boxes are normalized against the source image. */
export type PhotoSide = 'top' | 'bottom' | 'detail';
export type Confidence = 'low' | 'medium' | 'high';

export interface PhotoInput { id: string; side: PhotoSide; dataUrl: string }
export interface AnalyzeRequest { images: PhotoInput[] }
export interface NormalizedBounds { x: number; y: number; width: number; height: number }

export type ComponentKind =
  | 'resistor' | 'capacitor' | 'inductor' | 'diode' | 'transistor'
  | 'ic' | 'connector' | 'testpoint' | 'unknown';

export interface ComponentObservation {
  id: string;
  imageId: string;
  kind: ComponentKind;
  designator: string | null;
  marking: string | null;
  valueText: string | null;
  bounds: NormalizedBounds;
  /** Qualitative provider confidence, not a calibrated probability of correctness. */
  confidence: Confidence;
  evidence: string;
  /** Inferred from incomplete topology, never silently treated as a confirmed role. */
  functionHypothesis: string | null;
  operationExplanation: string | null;
}

export interface ConnectionObservation {
  id: string;
  fromComponentId: string;
  toComponentId: string;
  /** Even observed connections remain observations until independently verified. */
  status: 'observed' | 'inferred' | 'unknown';
  confidence: Confidence;
  evidence: string;
}

export interface VisualFinding {
  id: string;
  imageId: string;
  bounds: NormalizedBounds;
  category: 'discoloration' | 'corrosion' | 'solder_issue' | 'uncertain';
  description: string;
  confidence: Confidence;
  evidence: string;
}

/** Photographic evidence and hypotheses are distinct from computed physical predictions. */
export interface VisionObservations {
  summary: string;
  components: ComponentObservation[];
  connections: ConnectionObservation[];
  findings: VisualFinding[];
  unknowns: string[];
}

export type CircuitFamily = 'rc' | 'buck' | 'analog_filter' | 'unknown';
export interface PhysicsParameter { componentId: string; name: string; value: number; unit: string; evidence: string }
export interface PhysicsInput {
  family: CircuitFamily;
  topology: {
    netlist: string;
    /** Human or CAD verification; vision output cannot set this automatically. */
    verified: boolean;
    evidence: string[];
  } | null;
  parameters: PhysicsParameter[];
  operatingConditions: {
    supplyVoltageV: number | null;
    loadCurrentA: number | null;
    switchingFrequencyHz: number | null;
  };
}

export interface PhysicsModelDescriptor {
  id: string;
  version: string;
  supportedFamilies: Exclude<CircuitFamily, 'unknown'>[];
}

export interface PhysicsPrediction {
  id: string;
  type: 'noise' | 'fault';
  targetComponentIds: string[];
  explanation: string;
  evidence: string[];
  confidence: Confidence;
}

export type PhysicsAssessment =
  | { status: 'not_configured' | 'needs_inputs'; missingInputs: string[]; message: string }
  | {
      status: 'completed';
      model: { id: string; version: string };
      predictions: PhysicsPrediction[];
      limitations: string[];
    };

export interface PhysicsReadiness { ready: boolean; modelConfigured: boolean; missingInputs: string[] }
