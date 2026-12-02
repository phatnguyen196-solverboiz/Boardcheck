# Research source catalog

Carried forward on 2026-11-27 from the public-source research in the project conversation.
These are 42 research records: 24 repair/engineering records, four discovery-only leads,
13 technical references, and one data-rights reference. They are not 42 independently
verified repair cases and are not a licensed training corpus.

The image-first product plan in PLAN.md supersedes the older RC-demo-first direction.
This catalog carries source descriptions forward; it does not claim a new access or
rights audit for every page in this commit.

## Evidence and access conventions

- A: documented engineering bench demonstration; internal reproduction still pending.
- B: the original author/user reports a repair outcome with supporting details; keep the
  scope of that outcome and any remaining faults.
- C: guidance, mechanism, or plausible hypothesis rather than a confirmed repair record.
- D: discovery metadata or insufficient access; do not use as confirmed diagnostic truth.
- Technical: an implementation or research reference, evaluated separately from repair outcomes.

Access and reuse are separate fields. Indexed text, a solved badge, public video metadata,
or an accessible page does not establish training or redistribution permission. Unless
explicitly recorded otherwise below, reuse rights are **not reviewed**. Before ingestion,
check the original source and record author, version/date, access, retention, image/video
rights, retrieval rights and training rights.

## Repair cases and engineering sources

| ID | Original source | Evidence and access | Research note |
| --- | --- | --- | --- |
| S01 | [Ken Shirriff  Model 240 power-supply repair](https://www.righto.com/2019/11/understanding-and-repairing-power.html) | B; author/user reported; reuse not reviewed | The original case includes measurements and a power-supply repair. Contact through a screw and heatsink was open; tightening the screw restored the rail. The complete device still needed further testing. |
| S02 | [xDevs  HP 3458A repair worklog](https://xdevs.com/fix/hp3458a_u3/) | B; author/user reported; reuse not reviewed | The instrument worklog shows before-and-after measurements. Several components were involved; record each intervention separately along with any remaining faults. |
| S03 | [REWA LAB  iPhone X does not turn on with high startup current](https://rewa.tech/fix-iphone-x-wont-turn-large-boot-current-step-step/) | B; author/user reported; reuse not reviewed | The author traced a PP_VDD_MAIN short to C2990 and reported that the phone booted after the short was cleared. The cause of the capacitor failure was not demonstrated. |
| S04 | [Gough Lui  Broken USB drive and data recovery](https://goughlui.com/2015/07/31/project-physically-damaged-usb-drive-repair-data-recovery/) | B; author/user reported; reuse not reviewed | Photos show torn pads and traces. Reconnecting them restored data access. This is a useful example of mechanical interconnect damage. |
| S05 | [dcddcc  Agilent 34410A repair](https://www.dcddcc.com/blog/2018-08-12-agilent-34410a-digital-multimeter-repair.html) | B; author/user reported; reuse not reviewed | Distinguishes a zero-calibration issue from an open R465 in the AC path. Keep the tests that did not resolve the problem as well. |
| S06 | [Repair Wiki  Galaxy Z Fold 4 fake charging](https://repair.wiki/w/How_To_Repair_Samsung_Galaxy_Z_Fold_4_Fake_Charing) | B; author/user reported; reuse not reviewed | The community report associates a V_BATT short with ASL01 and reports that the device booted and charged after the intervention. The brief writeup uses measurement terminology that needs expert review. |
| S07 | [Repair Wiki  iPhone 8 does not power on](https://repair.wiki/w/How_To_Fix_an_iPhone_8_That_Has_No_Power._Does_Not_Boot) | C; guidance/mechanism; reuse not reviewed | This general guide notes that a hot PMIC may be supplying a shorted load. Do not treat every suggestion as a case confirmed by measurement. |
| S08 | [ST Community  Unexpected STDRIVE101 VDS protection trigger](https://community.st.com/stm32-mcus-motor-control-34/unexpected-vds-protection-trigger-with-stdrive101-stl110n10f7-151696) | B; author/user reported; reuse not reviewed | The user measured REG12 and the gate signal and reported the fault cleared after correcting REG12 bypassing. An ST engineer offered guidance; the outcome is user-reported. |
| S09 | [NXP Community  PCA9615 fails after a short time](https://community.nxp.com/t5/Other-NXP-Products/PCA9615-fails-after-short-time/m-p/1810326) | B; author/user reported; reuse not reviewed | The user reported power-rail overshoot and no further failures after adding protection. Retain the power and interface conditions and the limits of the evidence. |
| S10 | [ADI EngineerZone  ADAU1787 missing DVDD](https://ez.analog.com/dsp/sigmadsp/f/q-a/598349/regarding-the-issue-of-the-adau1787-s-power-on-startup-the-normal-power-supply-dvdd-does-not-output-any-voltage) | B; author/user reported; reuse not reviewed | The user reported that X-ray inspection found a solder defect and that the board worked after repair. This was not an independent verification by the manufacturer. |
| S11 | [Infineon Community  Gate resistor BSC123N08NS3](https://community.infineon.com/t5/MOSFET-Si-SiC/Gate-resistor-for-Mosfet-bsc123n08ns3/td-p/915106) | B; author/user reported; reuse not reviewed | The report describes better EMC after a gate resistor change; an engineer noted the need to check loss, temperature, and dead time. Record this as conditional symptom mitigation. |
| S12 | [Analog Devices  Parasitic Oscillation in Hot Swaps](https://www.analog.com/en/resources/analog-dialogue/raqs/raq-issue-224.html) | A; bench published, reproduction pending; reuse not reviewed | A bench experiment reproduced the oscillation and included before-and-after waveforms. Placing the gate resistor close to the MOSFET was part of the solution. |
| S13 | [Analog Devices  Instability Due to Capacitive Loading](https://www.analog.com/en/resources/analog-dialogue/articles/techniques-to-avoid-instability-capacitive-loading.html) | A; bench published, reproduction pending; reuse not reviewed | The test circuit shows op-amp ringing, including an OP1177 example with a 2 nF load. A series resistor reduced ringing with trade-offs at the load. |
| S14 | [Analog Devices  AN 1454 Troubleshooting Power Supply](https://www.analog.com/en/resources/app-notes/an-1454.html) | C; guidance/mechanism; reuse not reviewed | The official ADP1074 and ADP1071 procedure covers startup, hiccup, droop, and feedback. It is a device-family troubleshooting tree, not repair-case statistics. |
| S15 | [Analog Devices  Negative resistance and power-supply oscillation](https://www.analog.com/en/resources/analog-dialogue/raqs/raq-issue-211.html) | C; guidance/mechanism; reuse not reviewed | A supply with a stable control loop can still oscillate because of its input network. Damping must be designed for the specific circuit. |
| S16 | [Richtek  AN079 Output Ripple Measurement Methods II](https://www.richtek.com/en/design-support/application-notes/an079) | A; bench published, reproduction pending; reuse not reviewed | An LED and probe experiment showed environmental interference entering the measurement. Record bandwidth, probe type, and ground reference. |
| S17 | [Power Integrations  AN95 InnoSwitch3 PD Design Guide](https://www.power.com/sites/default/files/documents/an-95_innoswitch3-pd_design_guide.pdf) | C; guidance/mechanism; reuse not reviewed | Table 15 maps symptoms to possible causes and checks. Reuse its diagnostic structure, not every detail, for other supplies. |
| S18 | [Microchip  AN607 Power up Trouble Shooting](https://ww1.microchip.com/downloads/en/AppNotes/00000607C.pdf) | C; guidance/mechanism; reuse not reviewed | The flowchart checks power, reset, clock, configuration, and program execution. The note warns that measurement can affect the oscillator. |
| S19 | [Murata  Failure mode and cause of MLCC](https://www.murata.com/-/media/webrenewal/support/faqs/products/capacitor/ceramiccapacitor/qlty/0015/failuremodecauseofmlcc.ashx?cvid=20180115054747448400&la=en-sg) | C; guidance/mechanism; reuse not reviewed | The MLCC failure diagram helps build a causal model. It is a mechanism reference, not an individual repair report. |
| S20 | [EEVblog  APC Back UPS CS650 charging issue](https://www.eevblog.com/forum/repair/apc-back-ups-cs-650-charging-circuitry-issue/) | B/C; mixed outcomes; read entire timeline; automated access limited; reuse not reviewed | Some replies report a successful repair; others report only improvement. Read the full timeline and retain each person's level of confirmation. The site may limit automated access. |
| S21 | [Electronics StackExchange  LM350 variable voltage regulator SNAFU](https://electronics.stackexchange.com/questions/309991/lm350-variable-voltage-regulator-snafu/309999) | B; author/user reported; indexed/limited direct access; reuse not reviewed | The author identified a faulty solder joint in a later update. Grade B is based on an index of the original source; detailed post-repair measurements are missing. Other answers are not confirmed fixes. |
| S22 | [All About Circuits  Monitor power board bulging capacitors](https://forum.allaboutcircuits.com/threads/solved-troubleshooting-bulging-capacitors-on-a-monitor-power-board.208651/) | B; author/user reported; reuse not reviewed | The original poster reports that the monitor worked after capacitor replacement and included photos. Grade B; no before-and-after ESR or ripple measurements or durability follow-up. |
| S27 | [MacRumors  LiteOn PA2311 iMac power supply, page 5](https://forums.macrumors.com/threads/looking-for-schematic-diagram-of-27-2009-2011-imac-power-supply-pa-2311-02a-liteon.2243174/page-5) | B; author/user reported; reuse not reviewed | Some users measured an open resistor and reported that the supply worked after repair. Others reported residual noise. These are grade B cases with different confirmation scopes. |
| S28 | [Overclockers UK  Dead Dell 3008WFP monitor](https://forums.overclockers.co.uk/threads/how-to-repair-a-dead-dell-3008wfp-monitor.18460501/) | B; author/user reported; mixed and recurrent outcomes; reuse not reviewed | The community reports mixed outcomes, including recovery and rapid recurrence. Track each case and its follow-up duration separately; reuse rights have not been reviewed. |

## Discovery leads needing review

| ID | Original source | Evidence and access | Next action |
| --- | --- | --- | --- |
| S23 | [Điện Tử Việt Nam  VTB service discussion](https://www.dientuvietnam.net/forums/forum/%C4%90i%E1%BB%87n-t%E1%BB%AD-%E1%BB%A9ng-d%E1%BB%A5ng/%C4%90i%E1%BB%87n-t%E1%BB%AD-d%C3%A2n-d%E1%BB%A5ng/%C4%90i%E1%BB%87n-t%E1%BB%AD-truy%E1%BB%81n-h%C3%ACnh/16258-ai-gi%C3%BAp-m%C3%ACnh-m%E1%BB%9F-service-m%C3%A1y-vtb/page2) | C; indexed account, direct access not confirmed; reuse not reviewed | Indexed discussion of lost audio, a fault recurring after resoldering, and a hypothesis about leakage in the mute circuit. Grade C; the measurements and outcome in the case being discussed have not been verified. |
| S24 | [Badcaps  LiteON PA 2311 02A blown fuse solved](https://www.badcaps.net/forum/troubleshooting-hardware-devices-and-electronics-theory/troubleshooting-power-supplies-and-power-supply-design/79888-liteon-pa-2311-02a-blown-fuse-solved-imac-27?p=3767188) | D; original page blocked (403); reuse not reviewed | Grade D. The URL was located through a link from the original case; it returns 403. Cause, intervention, and outcome have not been reviewed; do not enter it as a confirmed case. |
| S25 | [Electronics Repair School  Asus ZenBook not charging](https://www.youtube.com/watch?v=dPxY2p5xl9Q) | D; original video metadata only; reuse not reviewed | Grade D. The original channel and video were identified. Review the video and check its transcript, timestamps, measurements, and results. Do not assign a component-level cause yet. |
| S26 | [Learn Electronics Repair  ATX PSU low output voltages LER109](https://www.youtube.com/watch?v=dRuMGGMwiGk) | D; original video metadata only; reuse not reviewed | Grade D. The metadata says the repair succeeded, but the full video has not been reviewed. Compare the before-repair portion with the results after repair. |

## Technical references

These support implementation and experiment design. They do not independently establish
photo-to-netlist accuracy or a general PINN noise/fault predictor.

| ID | Reference | Intended use and limit | Reuse status |
| --- | --- | --- | --- |
| T01 | [PRISM  PCB Recognition and Intelligent Schematic Mapping](https://github.com/KamMalinski/PRISM) | A semi-automated baseline goes from two-sided photos to a schematic with manual corrections. Review the license for the specific code version before reuse. | Check code/data/model license separately before copying or training |
| T02 | [Maliński and Okarma  Vision Based Reconstruction of Electrical Schematics 2026](https://www.mdpi.com/2079-9292/15/14/3125) | Includes 12 synthetic fixtures and a small real-photo trial. A consistent schematic export does not establish an electrically correct netlist. | Check code/data/model license separately before copying or training |
| T03 | [University of Florida  FPIC dataset](https://physicaldb.ece.ufl.edu/index.php/fics-pcb-image-collection-fpic/) | Includes 261 photos of 93 PCBs with component and text labels. Useful for recognition, not as trace ground truth. Verify data rights before use. | Check code/data/model license separately before copying or training |
| T04 | [KiCad  CLI PCB GLB export](https://docs.kicad.org/9.0/en/cli/cli.html) | Exports GLB for boards with existing CAD. Keep a separate mapping from mesh objects to components, pins, and nets. | Check code/data/model license separately before copying or training |
| T05 | [Three.js  GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) | Loads glTF in the browser. Geometry alone does not model electrical behavior. | Check code/data/model license separately before copying or training |
| T06 | [Three.js  Raycaster](https://threejs.org/docs/pages/Raycaster.html) | Supports selecting 3D objects and synchronizing the photo, schematic, nets, and component details. | Check code/data/model license separately before copying or training |
| T07 | [ngspice  Models and model parameters](https://ngspice.sourceforge.io/modelparams.html) | The solver requires a netlist, device models, run commands, and outputs. Some encrypted commercial models are not compatible with ngspice. | Check code/data/model license separately before copying or training |
| T08 | [Wokwi  ngspice wasm build](https://github.com/wokwi/ngspice-wasm) | Evidence that a WASM build is feasible. Benchmark stability and model compatibility; do not assume it is a production SDK. | Check code/data/model license separately before copying or training |
| T09 | [Ou et al.  PINN for Parameter Identification Buck Converter 2025](https://arxiv.org/abs/2504.20528) | Studies parameter identification and validates it in simulation. Some parameters are difficult to estimate reliably. | Check code/data/model license separately before copying or training |
| T10 | [University of Southern Denmark  KAN PINN electromagnetic PCB simulation 2025](https://portal.findresearcher.sdu.dk/en/publications/modular-meshless-electromagnetic-simulation-using-kan-based-physi/) | Studies PCB geometry and compares it against a solver. It does not establish that arbitrary board noise can be inferred from a photograph alone. | Check code/data/model license separately before copying or training |
| T11 | [Texas Instruments  Hot loops high dvdt and sensitive traces](https://www.ti.com/document-viewer/lit/html/SSZTAE5/GUID-1402DA8B-73DB-44B4-B203-A3AF307A6C45) | Useful for categorizing noise sources, current loops, and sensitive traces in a layout-warning layer. | Check code/data/model license separately before copying or training |
| T12 | [InteractiveHtmlBom  Interactive board and component lookup](https://github.com/openscopeproject/InteractiveHtmlBom) | An example of component interaction and underlying board data. It covers one part of the workflow, not simulation or diagnosis. | Check code/data/model license separately before copying or training |
| T13 | [Texas Instruments  TPS62160 product and simulation models](https://www.ti.com/product/TPS62160) | A candidate power board with an EVM and public models. Check model compatibility and distribution rights before choosing it. | Check code/data/model license separately before copying or training |

## Data-rights reference

- **D01 [iFixit  API pricing and AI data rules](https://www.ifixit.com/Developers/Pricing)**: The current page requires a separate license for training and restricts retention of API data. Recheck the terms at integration.

## Intake record required before use

```text
source_id / underlying_case_id:
original_author / URL / publication and revision dates:
board_model / board_revision / topology:
symptom and operating conditions:
measurement_before / instrument / probe references / units:
hypotheses and failed attempts:
failed_component / root_cause / intervention (separate fields):
measurement_after / functional checks / remaining symptoms / follow_up:
evidence_level / reviewer / reviewer_date:
access_status / captured_version:
read_permission / storage_permission / retrieval_permission:
image_video_redistribution_permission / training_permission:
duplicate_of / translated_from / source_conflicts:
```

Prioritize several independent producers and source types rather than many reposts of
one successful repair. Keep failed repairs, partial recovery, calibration issues, firmware
or configuration causes, and measurement artifacts in the collection. Any case returned
to a user must retain its original evidence level and conditions of applicability.
