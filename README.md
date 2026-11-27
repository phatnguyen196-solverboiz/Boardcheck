# Boardcheck

Boardcheck turns photographs of real printed circuit boards into structured visual
observations, then combines verified circuit information with physics-informed neural
networks to investigate possible noise and faults.

The main flow is **photo → vision AI → evidence-linked circuit draft → physical input
verification → PINN prediction → locations and explanations on the board**. Image annotations,
an HTML redraw with paths, and an approximate 3D view help users inspect the result.
The intended users are people learning
electronics and technicians diagnosing boards.

## Bootstrap scope

The first milestone establishes photo upload, a server-side vision API boundary, validated
analysis contracts, linked image annotations, and explicit PINN readiness states. It does
not include trained PINN weights or a completed PCB training dataset. A photo alone cannot
confirm hidden copper, unmarked component values, operating conditions, or an actual fault.

The app must show what was observed, what was inferred, and what additional information
the physical model needs. Approximate geometry is labeled as such. A visual finding is
kept separate from a PINN prediction.

## Development

Use Node.js 22.12 or newer and npm. From the repository root:

```sh
npm ci
npm run dev
```

Before starting, copy `.env.example` to `.env` and fill the server key. In PowerShell:

```powershell
Copy-Item .env.example .env
```

The workbench opens at `http://127.0.0.1:5173`. Without a key it can still preview photos
and display the missing configuration.

Configure vision keys on the server using the root `.env.example`. With free-tier accounts,
the API tries `GEMINI_API_KEY`, `GROQ_API_KEY`, then `OPENROUTER_API_KEY` and moves to the
next when one is rate limited. OpenAI remains available with `OPENAI_API_KEY`; when free
providers are configured it needs `VISION_ALLOW_OPENAI_FALLBACK=1` to join their chain.
See `docs/API.md` for cooldowns and billing caveats. Model accuracy on PCB photos still
needs the vision benchmark. Optional `PINN_SERVICE_URL` and `API_PORT` (local default 8787)
configure other services. Never put an API key in browser
code or a `VITE_` variable. The local
app should report an explicit configuration state when the provider or PINN service is absent.

```sh
npm run typecheck
npm test
npm run build
# All required checks together
npm run check
```

Tests that mock a provider validate the integration boundary, not the accuracy of a live
vision model. See the work log for the checks actually completed on a given revision.

## Repository map

| Area | Responsibility |
| --- | --- |
| `apps/web` | Photo workbench, image overlays, selection, approximate 3D, result states |
| `packages/core` | Shared vision and physics contracts, reference validation, readiness rules |
| `packages/api` | Server-only provider integration and request validation |
| `docs` | Plan, architecture, task ownership, decisions, sources, and implementation log |

Directories for later model training, benchmarks, and repair retrieval are introduced only
when their task is claimed and their contracts have been agreed.

## Working with several agents

Start with [AGENTS.md](AGENTS.md), claim a task from [the task board](docs/TASKS.md), and use
the [handoff format](docs/HANDOFF.md). Shared contracts and dependencies have designated
owners. Changes enter the shared baseline after review and verification.

- [Product and implementation plan](docs/PLAN.md)
- [Architecture and evidence boundaries](docs/ARCHITECTURE.md)
- [Local API and PINN service contract](docs/API.md)
- [Tasks and agent prompts](docs/TASKS.md)
- [Decision log](docs/DECISIONS.md)
- [Implementation log](docs/WORKLOG.md)
- [Validation and model release gates](docs/VALIDATION.md)
- [Bootstrap verification](docs/QA.md)
- [Research source catalog](docs/SOURCE_CATALOG.md)

Public research links are a discovery catalog, not a licensed training corpus. Dataset,
model, image, and repair-case reuse rights must be checked separately.
