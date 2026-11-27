# Boardcheck agent entry point

## Product scope

Boardcheck primarily analyzes **real PCB photographs with a vision AI API**, then uses
verified physical inputs and a validated PINN model to predict noise or fault hypotheses.
The interactive board and approximate 3D view explain and locate the analysis.
Learning and repair guidance build on this same evidence; a generic circuit simulator is not
the primary product.

Read `docs/PLAN.md`, `docs/TASKS.md`, `docs/ARCHITECTURE.md`, and the latest entries in
`docs/WORKLOG.md` before editing. The image-first scope in these files supersedes the
earlier RC-demo direction. There are no trained PINN weights or licensed training corpus
in the bootstrap merely because the API contract exists.

## Shared work and ownership

- Claim a task in `docs/TASKS.md`; record owner, branch or worktree, and file boundaries.
- Separate agent sessions should use a task branch or isolated worktree. In a shared
  working tree, edit only assigned files and coordinate before touching another owner’s files.
- The integrator owns root package files, lockfiles, dependency installation, API integration,
  CI, and merges. Use one dependency installer at a time.
- `packages/core` owns shared contracts. Agree interface changes with its owner and the
  integrator before implementation; record material decisions in `docs/DECISIONS.md`.
- Do not revert another agent’s changes or mark its task complete without its handoff.
- Keep raw customer images, secrets, downloaded unlicensed models, and repair datasets out of Git.

## Evidence and physics rules

- Preserve the distinction between visible observation, inferred connection, user-verified
  topology, measured value, assumption, and physical model prediction.
- Keep source image IDs, normalized bounding boxes, and evidence attached to observations.
- Never silently promote a vision-inferred path to an electrically verified net.
- Never label visual suspicion or deterministic heuristics as a PINN result.
- PINN predictions require a loaded model, supported circuit family, required inputs,
  and model version. Otherwise return `not_configured` or `needs_inputs` as applicable.
- Geometry inferred from a photo is approximate. Hidden copper layers remain unknown.
- Keep units explicit; electrical parameters use SI. Do not overwrite measurements with simulations.
- Repair suggestions need applicable evidence, a discriminating test, and a post-repair check.

## Verification and handoff

Run `npm ci` when dependencies need installation, then `npm run check`. Do not run a second
installer while the integrator is changing dependencies. Add meaningful tests for invalid
inputs, reference integrity, inference failure paths, and any numerical behavior changed.

Use `docs/HANDOFF.md` for the completion report. Append actual commands and results to
`docs/WORKLOG.md`; distinguish planned, implemented, checked, and still unverified behavior.
Never claim a live provider or PINN test passed from a mocked transport test alone.
Do not silently assign a license to this project or to third-party content.
