# Local API contract

The API binds to `127.0.0.1`, default port 8787. Vite proxies `/api`. This local development
boundary needs BC-110 authentication/access controls before public hosting. Canonical
schemas and validators are in `packages/core/src`.

## Status

`GET /api/status` reports version, provider/model, configuration presence and image limits,
never a credential. `physics.configured` means an endpoint URL exists, not that a trained
model has been loaded or scientifically validated.

## Photo analysis

`POST /api/analyze`, `Content-Type: application/json`:

```json
{"images": [{"id": "top", "side": "top", "dataUrl": "data:image/png;base64,..."}]}
```

Limits: two PNG/JPEG/WebP images, 5 MiB and 40 megapixels each, 15 MiB JSON body. File metadata
and MIME are checked before the provider call. Local budget: two concurrent requests and
ten analysis/physics attempts per minute. Attempts after body parsing consume that budget.

Success returns `{id, createdAt, images, vision, physics}`. Image metadata includes IDs,
sides, dimensions, MIME and hashes, not image bytes. `vision` contains provider, model and
validated observations. Default `physics` explicitly reports no connected PINN model.

The adapter sends `store: false`. Clicking analysis sends images to the configured provider;
provider retention terms still apply. The app does not persist uploaded images or log raw
provider responses. Observation sessions expire after one hour; expired records are pruned
on a subsequent analysis. At most twenty records are retained and all disappear on restart.
No database or photo archive is implemented.

## PINN integration

`POST /api/physics/predict` accepts `{analysisId, input}`. The session must exist and input
component references must match its observations. `PhysicsInput` contains a circuit family,
topology with verification evidence, parameters with units/evidence and operating conditions.
The input editor is BC-103; the trained model is BC-104.

With `PINN_SERVICE_URL` configured:

1. `GET <url>/model` must return `{id, version, supportedFamilies}`.
2. Once minimum readiness checks pass, `POST <url>/predict` receives `{input, componentIds}`.

The response must pass `PhysicsAssessment`. A completed result requires the same model ID
and version, valid targets, supporting evidence and limitations. The service enforces its
scientific domain and extra prerequisites. Transport readiness is not model validation.

## Failures

Errors use `{error: {code, message}}`. Invalid input returns 400/413/415; missing vision
configuration 503; budget/concurrency limits 429; unavailable or invalid upstream results
502. Refused or incomplete vision output never becomes invented components. Local origin
checks are not a substitute for authentication in a hosted service.
