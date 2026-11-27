# Agent handoff and integration

## Before work

Read AGENTS and the plan, check the work log, claim a task, and agree file ownership.
The integrator confirms interface and dependency changes. Separate agent sessions should
use isolated branches/worktrees; a shared checkout requires strict file boundaries.

## Completion report

```text
Task ID:
Owner:
Branch/worktree and commit if any:
What changed and why:
Files changed:
Public contracts changed:
Commands run and actual results:
Live provider/model tests versus mocks:
Data/model source and reuse status:
Known limits and unverified behavior:
Suggested next task:
```

Research handoffs also identify data split, baseline, uncertain findings, rejected hypotheses,
and whether validation is simulated, measured, user-reported, or independently reproduced.

## Integration sequence

1. Review contract and ownership conflicts before merging changes.
2. Review image evidence, inference/verification boundaries, units and model claims.
3. Review credentials, uploaded data, third-party rights and generated artifacts.
4. Run relevant tests and the full root check after integration.
5. Inspect the main UI flows, errors and narrow viewport where UI changed.
6. Append the verified outcome and remaining work to WORKLOG, then update task status.

A completed software task does not establish model accuracy. Release a model only with
its manifest, domain, evaluation report and reproducible artifact/version.

## Work log discipline

Append entries instead of rewriting earlier outcomes. Correct an error with a new entry
that references it. Mark commands not run as pending. Record provider failures or blocked
data access without exposing keys, image contents, or private customer details.
