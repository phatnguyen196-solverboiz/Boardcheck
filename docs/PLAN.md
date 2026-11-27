# Boardcheck implementation plan

Updated 2026-11-27, Asia/Bangkok.

## Product decision

The primary product analyzes real PCB photographs with a vision AI API and uses PINN
models to predict possible noise or faults when physical inputs are sufficient. A board
view locates and explains the analysis. Learning and repair assistance are two uses of
this evidence, rather than separate products.

This scope supersedes the initial idea of making a curated RC simulator the first product.
A small known circuit may still be a controlled benchmark for a model, but it does not
stand in for analysis of an uploaded photograph.

## Intended experience

1. Upload a top photo and, when available, a bottom photo; add close-ups later.
2. The vision API decomposes the board into visible components, markings, plausible
   connections, image regions, and unknowns. It proposes component-function hypotheses
   and operating explanations with image evidence and explicit assumptions.
3. Inspect or correct the observations. The system distinguishes a visible trace from a
   connection inferred from package or topology conventions.
4. Provide or confirm circuit family, topology, component parameters, supply, load,
   switching/excitation conditions, and measurements required by the selected PINN model.
5. A supported, validated model predicts a noise or fault hypothesis with its input
   assumptions, model version, uncertainty, and applicable domain.
6. Inspect an HTML redraw with component relationships and paths, or select the result
   to highlight a component, region, or possible coupling path. The
   repair flow suggests the next measurement to distinguish competing causes.
7. Record the outcome and post-repair checks as evidence for the session.

## Milestones and release gates

The sequence below governs dependencies. Calendar estimates are planning ranges for a
small team, not a claim that arbitrary boards can be solved within a fixed schedule.

| Milestone | Deliverable | Exit evidence |
| --- | --- | --- |
| M0 Photo-first bootstrap | Upload workbench, server vision adapter, structured contracts, HTML redraw and paths, approximate 3D, PINN readiness states | Malformed inputs and bad provider output rejected; no key in client bundle; function hypotheses remain conditional; genuine missing-model state shown |
| M1 Vision evaluation | Permissioned PCB image set with component, marking, visible-trace, and unknown labels | Board-separated test split; baseline results and failure examples; correction effort measured |
| M2 Physical input verification | Draft observations mapped to editable pins/nets, provenance, and operating inputs | Unverified topology cannot silently enter physical inference; boundary conditions recorded |
| M3 First bounded PINN | One circuit family, reproducible training, versioned model artifact, baseline comparison | Held-out measured/solver cases, uncertainty and out-of-domain tests, documented model card |
| M4 Noise and fault localization | Supported model results linked to image objects; competing fault hypotheses and next tests | Correct region/component resolution, unknown fault cases, false confident diagnoses measured |
| M5 Repair knowledge and pilot | Source-aware retrieval, technician sessions, post-repair outcomes | Relevant cases with traceable evidence, qualified suggestions, prospective user evaluation |

Suggested initial schedule: M0 in weeks 1–2; vision evaluation and physical-input tooling
in weeks 3–6; bounded PINN research and source curation in parallel from weeks 3–10;
integration and pilot in weeks 11–16 if the model gate passes. Re-estimate after the first
dataset and model baseline. The app should remain useful for visual inspection when the
PINN gate has not passed.

## Current implementation boundary

The bootstrap implements the software boundary for a server-configured vision provider.
The first provider integration uses server-side OpenAI API settings and a configurable
model, behind an adapter. Keys stay on the server. Alternative providers can be integrated
through the same validated observation boundary.

PINN capability is represented by explicit inputs, a service contract, and readiness
states. There is no trained PCB PINN model or validated general fault predictor supplied
by the bootstrap. Model-backed predictions remain gated until an actual model is loaded
and its supported inputs and validation are known.

## Workstreams

### Image analysis

Start with component localization, readable markings, source bounding boxes, and explicit
unknowns. Include occlusion, glare, two-sided boards, repeated components, and unreadable
markings in evaluation. Readable output is not proof of correct connectivity. Confidence
labels from the vision model are qualitative and uncalibrated until evaluated.

### Circuit and physical inputs

Keep observations, inferred topology, confirmed topology, and operating conditions as
separate records. A model for a circuit fragment needs boundary conditions; simply dropping
unknown connections changes the physical problem. Hidden layers and inaccessible component
values may require CAD, datasheets, user corrections, or measurements.

### PINN research

Select one bounded family, such as a documented low-voltage converter or a controlled
filter network, after checking data and instrumentation. Define the governing equations,
input variables, identifiable parameters, output quantities, and fault classes. Compare
with conventional parameter fitting, solver sweeps, or a diagnostic tree on the same data.

For noise, distinguish intrinsic device noise, conducted ripple/ringing, and radiated or
coupled electromagnetic effects. An EMI field model needs geometry, stackup/materials,
excitation, and suitable boundary conditions. A visual suspicion map is a different output
from a computed field or measured noise level.

### Repair knowledge from many sources

Use the [source catalog](SOURCE_CATALOG.md) as a starting point. Add permissioned cases
from independent technicians, vendor engineers, forums, original videos, worklogs, and
Vietnamese repair communities. Initial curation target: 150–300 candidates from at least
15 independent source groups; select 40–60 cases for expert review. These are future
collection targets, not counts of a completed dataset.

Each case retains the board/revision, symptom, conditions, measurements, failed attempts,
intervention, remaining symptoms, post-repair checks, follow-up duration, source, and reuse
rights. Reposts and translations of one repair remain one underlying case.

## Verification

- Software: malformed uploads, missing configuration, failed requests, invalid output,
  dangling references, provider refusals/timeouts, and no secret leakage.
- Vision: component and marking precision/recall, visible connectivity, uncertainty,
  location error, and human correction time, split by board/design/revision.
- PINN: physical residuals, held-out error, identifiable parameters, uncertainty,
  operating-condition shift, unknown topology, and comparison against simpler baselines.
- Diagnosis: correct block/rail/component resolution, competing causes for the same
  symptom, next-test usefulness, false confident repair advice, and outcome after repair.
- Users: improved understanding for learners; fewer unnecessary component replacements
  and better measurement selection for technicians.

Do not publish a single overall “AI accuracy” number that mixes these different tasks.

## Explicit next decisions

The next agent tasks must settle dataset permissions, the first supported model family,
minimum physical inputs, a model validation protocol, and the live provider benchmark.
An inference service URL alone does not demonstrate physical accuracy. Deployment and
retention settings are selected after the image-handling flow is reviewed.
