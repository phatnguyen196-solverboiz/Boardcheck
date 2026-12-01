# Boardcheck skill handoff

The main entry point is [SKILL.md](../skills/boardcheck/SKILL.md). Install the entire containing directory. Runtime inputs are one or more source images, an evidence-linked case authored by the agent and a local ngspice executable. The model may describe the whole board or an explicitly bounded circuit block.

The integration run used native ngspice 38. Eight regression tests passed, including OP with a subcircuit model, transient resistor-network terminal currents and absorbed power, and an RC step response. The divider trace contained 232 time points. In headless Chrome, selecting the R2 image region and moving the time cursor to the high plateau displayed 2 V, 1 mA and 2 mW. The installed skill passed the skill-creator validator.

An independent agent used only the synthetic top view and a 3 V DC test request to reconstruct the divider. Its simulated values matched the circuit equations. This exercise covered a synthetic one-sided board. Accuracy and coverage on real photographed boards have not been benchmarked.
