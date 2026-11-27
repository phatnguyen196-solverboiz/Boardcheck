# Boardcheck decision log

Record a new entry when a decision changes interfaces, scope, model claims, dependencies,
or data rights. Preserve superseded decisions with a replacement link.

## ADR 001 Photo analysis is the primary product

Date: 2026-11-27. Status: accepted. Owner: integrator, following user clarification.

Boardcheck starts from real PCB photos. Vision AI proposes visible components and
connections; PINN models predict noise/faults after their required physical inputs are
available. The HTML redraw, component-function explanations, paths, and spatial board view
explain these results. This supersedes the earlier RC-demo-first direction. A known RC
circuit may be a benchmark, not the default product experience.

## ADR 002 Vision calls use a server boundary

Date: 2026-11-27. Status: accepted. Owner: integrator, following user preference.

The first vision integration uses an API and server-side credentials. The frontend sends
session images to the local API and receives validated structured observations. A provider
adapter keeps transport/model details separate from the shared core. No provider key is
included in client source, browser storage, or build-time public variables.

## ADR 003 Preserve uncertainty before physical inference

Date: 2026-11-27. Status: accepted. Owner: integrator and contract owner.

Observed, inferred, unknown, verified, measured, and predicted information have different
provenance. A visually inferred edge is not an electrically confirmed net. Unmarked values,
hidden copper, excitation, supply/load, and boundary conditions remain explicit inputs.

## ADR 004 No simulated PINN success state

Date: 2026-11-27. Status: accepted. Owner: integrator.

The bootstrap includes contracts and readiness states, not a pretrained general PCB PINN.
Completed predictions must identify an actual model version and supported input domain.
A visual suspicion map or heuristic cannot be represented as a PINN result. Missing models
and inputs remain visible and testable states.

## ADR 005 Shared contracts precede parallel integration

Date: 2026-11-27. Status: accepted. Owner: integrator.

`packages/core` owns runtime validation and canonical types. Web and API use these contracts.
The integrator owns package files, installs, CI, and integration. Other agents claim bounded
tasks and hand off files, checks, limitations, and a next step before integration.

## ADR 006 Public sources are a discovery catalog

Date: 2026-11-27. Status: accepted. Owner: documentation and data workstream.

Repair research spans vendor documentation, support forums, independent worklogs, community
cases, and original videos. Each case keeps evidence level, actual outcome, access status,
and reuse rights. Public access and a “Solved” title do not establish training permission
or verified root cause. Reposts of one case are deduplicated.
