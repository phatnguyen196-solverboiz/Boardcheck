# Work log

## 2026-12-01 · BC-111

Base df4d37adbc636f718083af315c472fb65c1ae733. Replaced the TypeScript web/PINN bootstrap with a repository-distributed agent skill. Kept the source-photo relationship, physical evidence and explicit uncertainty. The new case represents component pins, individual nets, local device models, external drive and load.

Verified locally with the following commands and checks.

- `python -m unittest discover -s tests -v` with NGSPICE set to a local ngspice 38 executable. Eight tests passed.
- `python skills/boardcheck/scripts/simulate.py examples/divider/case.json <new-directory> --ngspice <executable>` produced a schematic, netlist, solver data and an offline HTML report.
- The skill-creator quick validator accepted skills/boardcheck.
- Headless Chrome exercised click-to-select and time readout on the generated report. The independent agent exercise and numerical results are recorded in [HANDOFF.md](HANDOFF.md).

Historical web application records can be read at the base revision. The repository CI definition installs ngspice before running the same regression tests.
