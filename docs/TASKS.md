# Boardcheck task board

Updated 2026-11-27. The integrator maintains this board. Claim a task with owner, branch or
worktree, and file boundaries before editing. Status values: `ready`, `active`, `review`,
`done`, `blocked`. `done` requires the stated evidence, not only generated files.

## Current bootstrap

| ID | Task | Owner | Status | Depends on | File boundary | Acceptance |
| --- | --- | --- | --- | --- | --- | --- |
| BC-001 | Product plan and agent controls | repo_docs | done | User scope | README, AGENTS, docs | Image-first plan; tasks, source catalog, decisions, handoff and truthful log |
| BC-002 | Vision/physics contracts and validation | core_contracts | done | ADR 001–004 | packages/core | Strict provider schema; invalid IDs, bounds and references tested; explicit readiness states |
| BC-003 | Photo API and provider adapter | integrator | done | BC-002 | packages/api, scripts, root configuration | Server key; upload checks; provider error handling; no fabricated physics result |
| BC-004 | Image-first workbench | photo_web | done | BC-002, BC-003 | apps/web/index.html, apps/web/src | Upload, real request, evidence overlays, HTML redraw with paths, conditional function explanation, configuration/error states, approximate 3D label |
| BC-005 | Integrated checks and baseline | integrator | done | BC-001–004 | CI, root configuration, integration tests | Typecheck, tests, build; browser checks; actual results logged; Git baseline reviewed |
| BC-006 | Free-tier vision provider fallback | integrator | done | BC-003 | packages/api, .env.example, docs/API.md | Gemini/Groq/OpenRouter order; quota cooldown; actual provider attribution; OpenAI fallback opt-in; mock tests |

Root dependency changes are integrator-only. Do not run a second installer or edit the
lockfile from a parallel task. Coordinate shared schema changes with BC-002.

## Next agent work packages

| ID | Task | Status | Dependencies | Suggested boundary | Required handoff evidence |
| --- | --- | --- | --- | --- | --- |
| BC-101 | Source intake and rights audit | ready | BC-001 | research/sources, docs/SOURCE_CATALOG.md | Original-case IDs, evidence/access/reuse states, duplicates, negative outcomes, rights gaps |
| BC-102 | Permissioned vision benchmark | ready | BC-002, BC-101 | research/vision, dataset manifests | Image rights, board-separated split, annotation protocol, baseline and failure report |
| BC-103 | Verify/edit topology and inputs | ready | BC-002, BC-004 | Proposed graph modules and UI, agreed before work | Draft versus verified states, pin/net references, physical units, boundary inputs, tests |
| BC-104 | Select and train first bounded PINN | ready | BC-102 and scoped ground truth | research/pinn, model manifests | Equations, data split, reproducible training, baseline comparison, identifiability, model card |
| BC-105 | Integrate validated PINN runtime | ready | BC-003, BC-103, BC-104 | Dedicated model service/adapter | Real model version, supported inputs, timeout/failure/out-of-domain tests, verified inference |
| BC-106 | Noise and fault validation | ready | BC-104 | research/physics, benchmark reports | Distinct noise tasks; measured/solver truth; unseen conditions; unknown faults; localization limits |
| BC-107 | Repair-case retrieval | ready | BC-101, BC-002 | Dedicated retrieval package | Applicable source evidence, board/revision matching, citations, failed-attempt preservation |
| BC-108 | Technician measurement workflow | ready | BC-103, BC-107 | Session/measurement contract then UI | Two measurement references, instruments/conditions, competing hypotheses, post-repair checks |
| BC-109 | Quality and model release gates | ready | BC-102, BC-106 | Evaluation tools, model cards | Calibration, false confident cases, regression set, reproducible release decision |
| BC-110 | Persistence and deployment review | ready | BC-005 | Agreed API/storage/deploy boundary | Retention, export/delete, access rules, abuse/cost limits, secret review |

“Ready” means the task can be claimed for scoping or independent preparation. Its dependent
implementation must wait for prerequisite interfaces/data. Research tasks can produce a
negative result; a documented failed model baseline is a valid handoff.

## Prompts to give another agent

### Data and repair sources

> Take BC-101. Read AGENTS.md and docs/PLAN.md. Work only on research/sources and the source
> catalog after claiming the task. Curate original cases from several independent sources,
> including Vietnamese technicians where available. Record measurements, failed attempts,
> intervention, remaining symptoms, outcome, access and reuse rights. Deduplicate reposts.
> Do not download a corpus or claim training permission from public visibility. Hand off
> a manifest, review protocol, limitations, and validation performed. Do not alter app code.

### Vision evaluation

> Take BC-102. Agree the dataset contract with the core owner. Build a permissioned benchmark
> for real PCB photos covering components, markings, visible connections, occlusion and
> unknowns. Split by physical board/design/revision. Evaluate a configured provider without
> committing credentials or customer images. Report correction effort and failure examples,
> not a combined accuracy score. Keep changes under research/vision and manifests.

### PINN research

> Take BC-104. Choose one bounded circuit family with available ground truth. Specify inputs,
> governing equations, boundary conditions, identifiable parameters and outputs before training.
> Compare against a conventional solver/fitting baseline on the same held-out cases. Produce
> reproducible training, a model manifest/card, uncertainty and out-of-domain criteria. Do not
> claim a general image-to-fault model or mark simulated validation as a real-board test.

### Editable circuit model

> Take BC-103. Coordinate a contract proposal before changing shared types. Connect image
> observations to editable component/pin/net records and physical inputs while preserving
> observed, inferred and verified provenance. Prevent unknown paths from silently entering
> PINN inference. Agree file boundaries with the UI owner; include meaningful validation tests.

### Repair retrieval

> Take BC-107. Use only cases with recorded reuse status and provenance. Retrieve by board,
> revision, topology, symptom and compatible measurements. Return why a case applies, missing
> evidence, source and outcome. Preserve competing causes and failed repairs. Do not invent
> repair-success percentages or copy unlicensed content into the repository.

## Task update format

Append an entry to WORKLOG and update the row:

```text
Task: BC-xxx
Owner and branch/worktree:
Status: active | review | done | blocked
Files owned / changed:
Contract impact:
Checks and actual result:
Evidence or model limits:
Next action / dependency:
```
