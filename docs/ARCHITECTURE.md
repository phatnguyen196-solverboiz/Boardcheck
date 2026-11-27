# Boardcheck architecture

## Data flow

```mermaid
flowchart TD
  A[PCB photos and user context] --> B[Server input validation]
  B --> C[Vision provider adapter]
  C --> D[Validated observations and image evidence]
  D --> E[Editable draft components and connections]
  E --> F[Verified topology and physical inputs]
  F --> G[PINN readiness gate]
  G -->|Supported model and sufficient inputs| H[PINN inference service]
  G -->|Missing inputs or model| I[Explicit readiness state]
  H --> J[Predictions with model version and limits]
  D --> K[Image overlays HTML redraw and approximate 3D]
  J --> K
  D --> L[Repair case retrieval]
  J --> L
  L --> M[Hypotheses and next measurements]
  M --> F
```

The first source of truth is image evidence. An HTML redraw shows component relationships
and paths; Three.js offers an approximate spatial view. Function hypotheses and operating
explanations retain evidence and assumptions. Rendering geometry does not determine
electrical correctness.

## Modules

| Module | Owns | Must not do |
| --- | --- | --- |
| Web | Upload, selection, overlays, HTML redraw and paths, result presentation, approximate 3D | Embed provider keys, invent missing model results, silently confirm inferred paths |
| API | Request limits, provider transport, error normalization, server configuration | Trust provider JSON without validation, expose secrets in status/errors |
| Core | Canonical types/schema, reference validation, physical readiness contracts | Depend on browser rendering or a specific provider transport |
| Future model service | Bounded PINN inference and reproducible model metadata | Accept unsupported topology without reporting out-of-domain status |
| Future research/data | Dataset manifests, splits, source rights, model cards and benchmarks | Commit customer images or assume public content permits training |

Exact exported types and schemas live in `packages/core`; prose in this document describes
the trust boundaries rather than duplicating a second executable schema.

## Evidence states

| State | Example | Meaning |
| --- | --- | --- |
| Observed | A marking or visible surface trace in an image region | A visual observation, which may still be mistaken |
| Inferred | A possible connection under an obscuring package | A hypothesis requiring confirmation |
| Unknown | Hidden layer or unreadable capacitor value | Missing input; preserve it explicitly |
| Verified | User-reviewed topology or documented CAD association | Confirmation with its own provenance and scope |
| Measured | Voltage, current, waveform, resistance with probe conditions | Instrument observation, separate from nominal/model values |
| Predicted | Noise/fault output from an actual model version | Conditional result inside the model’s supported domain |

Do not infer “verified” from a vision confidence label. Do not convert a visually detected
burn mark into a confirmed root cause. A damaged component can be a consequence of an
upstream fault.

## Image and spatial conventions

Observations reference an uploaded image ID. Bounding boxes are normalized to that image,
not to a guessed board dimension. Top/bottom images require a registration transform
before shared physical coordinates are meaningful. Package height, scale, and hidden
geometry inferred from a photo are approximations.

The browser and server both validate uploads, with server checks authoritative. The
implementation limits accepted image formats and sizes and rejects unsupported content.
Provider requests should include only the submitted session images and necessary context.

## Physical readiness

The readiness gate separates at least these cases:

- `not_configured`: a PINN model/service has not been supplied.
- `needs_inputs`: a model exists but its required verified topology, model parameters,
  operating conditions, measurements, or boundary conditions are missing.
- `completed`: a real inference completed and its output passed contract validation.

Failures and out-of-domain cases need explicit errors or states; a service failure is
not successful inference with an empty prediction list. The contract owner defines the
exact supported states and version metadata.

For a forward model, measurements may be optional if all other problem inputs are known.
For fault/parameter identification, the model’s observation and identifiability requirements
must be satisfied. These requirements belong in the model manifest, not in an LLM guess.

## API behavior

The intended local boundary includes provider status, image analysis, and a PINN adapter
or readiness response. The implementation is the authority for exact routes and environment
variable names. Status endpoints report configuration presence, never a key or credential.

Provider output is untrusted. Validate JSON shape, numeric finiteness, normalized bounds,
unique IDs, image references, and connection endpoints. Errors should distinguish an
invalid request, missing configuration, upstream failure, and invalid upstream output.

## State and persistence

The bootstrap may keep a session in browser memory. Persistence requires a separate task:
define ownership, retention, export/delete, sharing, and consent for training. Preserve
nominal design, measured state, and hypothetical scenarios separately. Session changes
and user verification actions need an audit trail when persistence is introduced.

## Security and cost boundaries

Provider keys are server-only. Restrict request size, concurrency, timeout, and number of
images before production exposure. Do not send arbitrary file paths or URLs from provider
output to the filesystem or network. Sanitize displayed model text through safe DOM APIs.
Customer images and API responses must not enter logs by default. Mock-based tests should
cover request validation and failure behavior without spending API quota.
