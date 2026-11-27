# Boardcheck implementation log

Entries are append-only. Dates use Asia/Bangkok. A plan, implementation, software check,
live inference, and physical validation are separate claims.

## 2026-11-27 Project bootstrap

- Repository: `phatnguyen196-solverboiz/Boardcheck`.
- The integrator cloned the requested repository and reported it was empty, with no commits.
- User asked to start implementation, keep a plan and log, and split bounded work for other agents.
- User clarified the primary scope: vision AI analyzes real PCB photos; PINN predicts
  possible noise/faults. The initial RC-demo-first direction was superseded.
- User selected a vision API with the key configured on the server.
- Parallel ownership: core_contracts owns shared types/validation; photo_web owns the photo
  UI; repo_docs owns README/AGENTS/docs; the integrator owns API, root config and integration.
- No trained PINN weights, completed vision benchmark, licensed repair corpus, or physical
  validation is claimed by this entry.

## 2026-11-27 Documentation foundation in progress

Task: BC-001. Owner: repo_docs. Status: active.

- Replaced the old RC-centric entry instructions with image-first product and evidence rules.
- Added product milestones, architecture, decision log, task board, handoff prompts and source catalog.
- The catalog is carried forward from earlier public-source research. It distinguishes
  repair reports, engineering guidance, technical references and discovery-only leads.
- Source descriptions are research summaries, not a training-ready dataset or a rights clearance.
- Verification pending: consistency review with final core/API names and commands, root
  typecheck/tests/build, browser checks, live provider request, and PINN model validation.

## 2026-11-27 Documentation handed off for integration

Task: BC-001. Owner: repo_docs. Status: review.

- Added the image-derived HTML redraw with paths and conditional component-function and
  operating explanations to the plan and architecture.
- Recorded server environment names supplied by the integrator: OPENAI_API_KEY,
  VISION_MODEL, optional OPENAI_BASE_URL and PINN_SERVICE_URL, and API_PORT default 8787.
- Source catalog contains 42 records with separate evidence/access and reuse status:
  24 repair/engineering records, four discovery leads, 13 technical references and one rights reference.
- Added validation gates for vision, topology, physical inference, fault localization and repair outcomes.
- Documentation check: 10 local Markdown files inspected, no broken local Markdown links;
  source catalog IDs counted as 42 unique records. External access/rights were not re-audited.
- Root software checks, live vision inference and physical model validation remain the
  integrator/research owners’ verification steps. This entry does not claim they passed.

## Entry template

```text
Date:
Task / owner / status:
Changes:
Files:
Contract decisions:
Checks run and result:
Not run or not verified:
Data/model provenance:
Next step:
```

## 2026-11-27 M0 integrated and locally verified

Tasks: BC-001 through BC-005. Owners: repo_docs, core_contracts, photo_web, integrator.

- Implemented the image-first upload workbench, OpenAI Responses adapter with strict
  structured output, runtime validation, evidence-linked image overlays and HTML/SVG
  redraw, conditional component-function explanations and an approximate lazy-loaded 3D view.
- Added server-only environment configuration, file/size/dimension checks, request budgets,
  local origin checks, provider failure handling and expiring in-memory observation sessions.
- Added a PINN service handshake and input/result gates, requiring model metadata,
  supported family, physical inputs, valid targets, evidence and limitations. No trained
  model or scientific noise/fault accuracy is claimed.
- Review caught a concurrent-upload reservation race and malformed-provider-envelope error
  handling. Both were fixed with focused regression tests before integration.
- Actual final software check: `npm run check` passed TypeScript, 43 tests in five files,
  and the Vite production build. The lazy Three.js bundle has a non-blocking size warning.
- Browser: desktop 1440 and mobile 390/320, real unconfigured local API, photo preview,
  browser-only mocked result flow, component selection, redraw, 3D, localized prerequisites,
  error recovery, no horizontal overflow at 320, and no page errors. See QA.md.
- Source catalog remains 42 research records with evidence/access/reuse distinctions.
  Added exact API integration documentation and copyable future-agent task prompts.
- Not run: a paid live vision request, a real-board vision accuracy benchmark, a trained
  PINN inference or physical measurements. No project API key was provided. Test fixtures
  are confined to tests/browser interception; no fabricated analysis is shipped in the UI.
- Deployment/remote CI is distinct from these local checks. This entry precedes the
  initial Git push; the GitHub Actions workflow will run on that push.
- Next tasks: BC-101 source intake, BC-102 vision benchmark and BC-103 editable topology.
  BC-104 can start scoping the first bounded PINN with its ground-truth requirements.

## 2026-11-27 GitHub baseline published and CI passed

- Initial implementation pushed to `main` at `887fa0ca6a992361cc90efc17b4595baa24142f3`.
- GitHub Actions `Check` completed successfully for that implementation:
  https://github.com/phatnguyen196-solverboiz/Boardcheck/actions/runs/45977839924
- The local working tree matched the pushed branch before this documentation-only entry.
- The temporary QA browser and owned preview server were stopped after verification.
- Live vision and scientific PINN validation remain the explicit next-step limits above.

## 2026-11-27 BC-006 free-tier vision routing

Owner/worktree: integrator, main working tree. Files: API config, vision router and tests,
API docs, environment example, task log. Gemini → Groq → OpenRouter are tried when their
server keys are configured. A provider returning 429 enters a one-hour in-memory cooldown;
the next request skips it. OpenAI is used alone for existing OpenAI-only setups and is
excluded from a mixed setup unless explicitly enabled. OpenRouter requires a `:free` model.
The analysis response records the provider that succeeded. No provider keys, photos or
upstream response bodies are logged or committed.

`npm run check` passed: TypeScript, 48 tests in six files, production build. Tests use
mocked provider transports, including quota fallback and cooldown. No live Gemini/Groq/
OpenRouter request or board-quality benchmark was run because no keys were provided.
Gemini/Groq billing tier must be controlled in each provider account; the application
cannot verify account charges itself.
