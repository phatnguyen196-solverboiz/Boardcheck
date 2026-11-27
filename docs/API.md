# Local API contract

The API binds to `127.0.0.1`, default port 8787. Vite proxies `/api`. This local development
boundary needs BC-110 authentication/access controls before public hosting. Canonical
schemas and validators are in `packages/core/src`.

## Status

`GET /api/status` reports version, the first configured provider/model, provider order,
configuration presence and image limits,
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

The OpenAI adapter sends `store: false`. Clicking analysis sends images to the configured
provider; provider retention terms still apply. The app does not persist uploaded images or log raw
provider responses. Observation sessions expire after one hour; expired records are pruned
on a subsequent analysis. At most twenty records are retained and all disappear on restart.
No database or photo archive is implemented.

### Vision provider fallback

Set server-side keys in an ignored `.env` file (see `.env.example`). If available, each analysis
tries Gemini (`gemini-2.5-flash`), then Groq (`qwen/qwen3.8-27b`), then OpenRouter
(`nvidia/nemotron-3.5-super-vl:free`). A provider that returns 429 is skipped for one hour
in this API process; the next provider receives the same photos. The server also moves on
after credential, transport, provider-response or validation failures. It does not retry a
request on the same provider during that attempt. Refusal and invalid input stop the chain.
The response identifies the provider and model that actually succeeded. Cooldowns reset on
server restart. When all configured providers fail, the API returns an error and no board is
invented. An OpenRouter model must end in `:free` to enter this fallback chain.

With free providers configured, OpenAI is excluded unless `VISION_ALLOW_OPENAI_FALLBACK=1`.
For backward compatibility, an installation with only `OPENAI_API_KEY` still uses OpenAI.
Free-tier status for Gemini and Groq depends on the provider account's billing settings;
the API cannot prove that an upgraded account remains free. Keep those accounts on their
free tiers to avoid charges. Free capacity, model availability and privacy terms may change.
No live provider call has been verified without user-supplied credentials.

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
