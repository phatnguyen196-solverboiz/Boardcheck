# Validation and model release gates

## Keep the claims separate

| Claim | Minimum evidence | Insufficient evidence |
| --- | --- | --- |
| API integration works | Contract, transport/error tests, then a separately recorded live request | A mocked response alone |
| Vision locates components | Permissioned held-out real-board images and reviewed labels | A plausible-looking overlay |
| Connections are correct | Pin/net ground truth with visibility/verification status | A schematic that opens without error |
| PINN predicts a physical quantity | Actual versioned model, supported domain, held-out solver/measured comparison | Service URL configured or rules returning text |
| Fault is localized | Known fault ground truth and resolution level, including competing/unknown faults | Similar forum symptom or a hot component |
| Repair succeeds | Defined electrical and functional checks after intervention, remaining symptoms and follow-up | “Boots” or “Solved” without scope |

## Bootstrap checks

The integrator runs the root typecheck, tests and build. Unit/integration tests should cover
malformed images, unsupported types/sizes, invalid normalized bounds, duplicate IDs,
unknown image/connection references, missing configuration, upstream rejection/failure,
and invalid structured output. PINN results remain gated when the model or physical inputs
are absent. Browser review covers uploads, loading, errors, selection, redraw and WebGL fallback.

A live request requires a server key configured by the user. Record provider/model, date,
request outcome and sanitized failure details separately. Do not put keys, customer images
or raw responses into the work log.

## Vision benchmark

Split by board/design/revision rather than image crops. Include repeated packages, blurred
or unreadable markings, glare, occlusion, top/bottom mismatch and out-of-scope boards.
Score components, markings and visible connections separately. Measure false assertions
on hidden paths, qualitative confidence behavior, location error, and time to correct the
draft. Retain failure examples with permission and provenance.

## First PINN experiment

Before training, state the circuit family, governing equations, model parameters, excitation,
operating range, boundary conditions, measurements, and output quantities. Record which
parameters can actually be identified from the available observations. A lack of enough
independent observations is an input limit, not a model bug to hide with a confident answer.

Use the same held-out split and information budget for the PINN and conventional solver,
fitting/sweep or diagnostic-tree baseline. Report error by quantity and operating condition,
physical residuals, uncertainty, out-of-domain behavior, preprocessing/training/inference
cost and reproducibility. Keep simulated validation distinct from actual bench measurements.

## Fault and noise evaluation

Use cases with the same symptom and different causes, normal protection behavior, multiple
faults, unknown fault classes, bad measurements, and cases where the damaged part is only
a downstream consequence. Record whether the result localizes a block, rail, component or
pin. Evaluate the next discriminating measurement and confident wrong repair suggestions.

For noise, identify whether the target is intrinsic noise, ripple/ringing, coupling, or
radiation. Use the appropriate units, frequency/bandwidth, source/load, geometry and model.
Keep a heuristic risk label separate from a computed field level.

## Model release packet

- Versioned weights/artifact and checksum, code/config revision, required runtime.
- Data manifest, permissions, split IDs, annotation and review provenance.
- Model card with supported inputs, domain, known failure modes and exclusions.
- Reproducible training and evaluation commands with baseline comparison.
- Readiness validation, timeout/failure handling and out-of-domain tests.
- Reviewer and release decision, including a negative or deferred decision where appropriate.

No numerical acceptance threshold is claimed before the first baseline. The experiment
owner and reviewer set task-specific thresholds before looking at final held-out results.
