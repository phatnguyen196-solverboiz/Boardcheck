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
| S01 | [Ken Shirriff  Ca sửa nguồn Model 240](https://www.righto.com/2019/11/understanding-and-repairing-power.html) | B; author/user reported; reuse not reviewed | Ca gốc có đo và sửa khối nguồn. Tiếp xúc qua vít và heatsink bị hở; siết lại khôi phục rail. Kết quả toàn máy còn cần thử tiếp. |
| S02 | [xDevs  HP 3458A repair worklog](https://xdevs.com/fix/hp3458a_u3/) | B; author/user reported; reuse not reviewed | Worklog thiết bị đo có bảng đo trước và sau. Can thiệp nhiều linh kiện; giữ riêng từng hành động và phần lỗi còn lại. |
| S03 | [REWA LAB  iPhone X không bật với dòng khởi động lớn](https://rewa.tech/fix-iphone-x-wont-turn-large-boot-current-step-step/) | B; author/user reported; reuse not reviewed | Tác giả báo khoanh chập PP_VDD_MAIN tới C2990, hết chập và boot sau can thiệp. Nguyên nhân khiến tụ hỏng chưa được chứng minh. |
| S04 | [Gough Lui  USB bị gãy và phục hồi dữ liệu](https://goughlui.com/2015/07/31/project-physically-damaged-usb-drive-repair-data-recovery/) | B; author/user reported; reuse not reviewed | Ảnh pad và đường đồng bị xé, nối lại và đọc được dữ liệu. Phù hợp nhóm hỏng liên kết cơ khí. |
| S05 | [dcddcc  Agilent 34410A repair](https://www.dcddcc.com/blog/2018-08-12-agilent-34410a-digital-multimeter-repair.html) | B; author/user reported; reuse not reviewed | Phân biệt lỗi zero calibration với R465 hở trên đường AC; lưu cả các thử nghiệm không giải quyết được lỗi. |
| S06 | [Repair Wiki  Galaxy Z Fold 4 fake charging](https://repair.wiki/w/How_To_Repair_Samsung_Galaxy_Z_Fold_4_Fake_Charing) | B; author/user reported; reuse not reviewed | Ca cộng đồng báo chập V_BATT liên quan ASL01, sau xử lý boot và sạc. Bài ngắn, thuật ngữ phép đo cần chuyên gia chuẩn hóa. |
| S07 | [Repair Wiki  iPhone 8 không lên nguồn](https://repair.wiki/w/How_To_Fix_an_iPhone_8_That_Has_No_Power._Does_Not_Boot) | C; guidance/mechanism; reuse not reviewed | Hướng dẫn tổng hợp; PMIC nóng có thể đang dẫn dòng tới tải chập. Không coi mọi hướng dẫn là một ca đã đo xác nhận. |
| S08 | [ST Community  STDRIVE101 kích hoạt bảo vệ VDS bất thường](https://community.st.com/stm32-mcus-motor-control-34/unexpected-vds-protection-trigger-with-stdrive101-stl110n10f7-151696) | B; author/user reported; reuse not reviewed | Người dùng đo REG12 và tín hiệu gate, báo hết fault sau sửa bypass REG12. Có kỹ sư ST hướng dẫn; kết quả do người dùng xác nhận. |
| S09 | [NXP Community  PCA9615 hỏng sau thời gian ngắn](https://community.nxp.com/t5/Other-NXP-Products/PCA9615-fails-after-short-time/m-p/1810326) | B; author/user reported; reuse not reviewed | Người dùng báo overshoot trên rail nguồn và hết sự cố sau bổ sung bảo vệ. Giữ điều kiện nguồn, giao tiếp và giới hạn độ tin cậy. |
| S10 | [ADI EngineerZone  ADAU1787 không có DVDD](https://ez.analog.com/dsp/sigmadsp/f/q-a/598349/regarding-the-issue-of-the-adau1787-s-power-on-startup-the-normal-power-supply-dvdd-does-not-output-any-voltage) | B; author/user reported; reuse not reviewed | Người dùng báo X-ray phát hiện hàn lỗi và board chạy sau sửa. Chưa phải báo cáo kiểm chứng độc lập của hãng. |
| S11 | [Infineon Community  Gate resistor BSC123N08NS3](https://community.infineon.com/t5/MOSFET-Si-SiC/Gate-resistor-for-Mosfet-bsc123n08ns3/td-p/915106) | B; author/user reported; reuse not reviewed | Báo cáo cải thiện EMC sau đổi điện trở gate; kỹ sư nhắc kiểm tra tổn hao, nhiệt và dead time. Lưu như biện pháp giảm triệu chứng có điều kiện. |
| S12 | [Analog Devices  Parasitic Oscillation in Hot Swaps](https://www.analog.com/en/resources/analog-dialogue/raqs/raq-issue-224.html) | A; bench published, reproduction pending; reuse not reviewed | Thử nghiệm bench tái tạo dao động và có dạng sóng trước sau; vị trí điện trở gate sát MOSFET là một phần của giải pháp. |
| S13 | [Analog Devices  Instability Due to Capacitive Loading](https://www.analog.com/en/resources/analog-dialogue/articles/techniques-to-avoid-instability-capacitive-loading.html) | A; bench published, reproduction pending; reuse not reviewed | Mạch thử op-amp có ringing, ví dụ OP1177 tải 2 nF; điện trở nối tiếp giảm ringing kèm đánh đổi trên tải. |
| S14 | [Analog Devices  AN 1454 Troubleshooting Power Supply](https://www.analog.com/en/resources/app-notes/an-1454.html) | C; guidance/mechanism; reuse not reviewed | Quy trình chính thức cho ADP1074 và ADP1071: startup, hiccup, droop, feedback. Đây là cây chẩn đoán theo họ IC, không phải thống kê ca sửa. |
| S15 | [Analog Devices  Negative resistance và dao động nguồn xung](https://www.analog.com/en/resources/analog-dialogue/raqs/raq-issue-211.html) | C; guidance/mechanism; reuse not reviewed | Giải thích nguồn đang ổn định vòng điều khiển vẫn dao động do mạng đầu vào. Giải pháp damping cần tính theo mạch cụ thể. |
| S16 | [Richtek  AN079 Output Ripple Measurement Methods II](https://www.richtek.com/en/design-support/application-notes/an079) | A; bench published, reproduction pending; reuse not reviewed | Thử nghiệm đèn LED và probe cho thấy nhiễu môi trường lọt vào phép đo. Cần lưu băng thông, đầu dò và tham chiếu mass. |
| S17 | [Power Integrations  AN95 InnoSwitch3 PD Design Guide](https://www.power.com/sites/default/files/documents/an-95_innoswitch3-pd_design_guide.pdf) | C; guidance/mechanism; reuse not reviewed | Table 15 là ma trận triệu chứng, nguyên nhân có thể và kiểm tra. Dùng cấu trúc chẩn đoán; không áp dụng mọi chi tiết sang nguồn khác. |
| S18 | [Microchip  AN607 Power up Trouble Shooting](https://ww1.microchip.com/downloads/en/AppNotes/00000607C.pdf) | C; guidance/mechanism; reuse not reviewed | Flowchart kiểm tra nguồn, reset, clock, cấu hình và thực thi chương trình. Có lưu ý phép đo có thể tác động oscillator. |
| S19 | [Murata  Failure mode and cause of MLCC](https://www.murata.com/-/media/webrenewal/support/faqs/products/capacitor/ceramiccapacitor/qlty/0015/failuremodecauseofmlcc.ashx?cvid=20180115054747448400&la=en-sg) | C; guidance/mechanism; reuse not reviewed | Sơ đồ cơ chế hỏng MLCC để xây quan hệ nhân quả. Là tài liệu cơ chế, không phải ca sửa đơn lẻ. |
| S20 | [EEVblog  APC Back UPS CS650 charging issue](https://www.eevblog.com/forum/repair/apc-back-ups-cs-650-charging-circuitry-issue/) | B/C; mixed outcomes; read entire timeline; automated access limited; reuse not reviewed | Có phản hồi báo sửa thành công và phản hồi chỉ mới thấy cải thiện; phải đọc hết timeline và giữ mức xác nhận từng người. Trang có thể hạn chế truy cập tự động. |
| S21 | [Electronics StackExchange  LM350 variable voltage regulator SNAFU](https://electronics.stackexchange.com/questions/309991/lm350-variable-voltage-regulator-snafu/309999) | B; author/user reported; indexed/limited direct access; reuse not reviewed | Tác giả cập nhật nguyên nhân là mối hàn lỗi. Mức B qua bản lập chỉ mục nguồn gốc; thiếu đo sau chi tiết. Không coi câu trả lời khác là thao tác đã sửa thành công. |
| S22 | [All About Circuits  Monitor power board bulging capacitors](https://forum.allaboutcircuits.com/threads/solved-troubleshooting-bulging-capacitors-on-a-monitor-power-board.208651/) | B; author/user reported; reuse not reviewed | Chủ bài báo monitor chạy sau thay tụ, có ảnh; mức B, thiếu đo ESR hoặc ripple trước sau và theo dõi độ bền. |
| S27 | [MacRumors  LiteOn PA2311 nguồn iMac trang 5](https://forums.macrumors.com/threads/looking-for-schematic-diagram-of-27-2009-2011-imac-power-supply-pa-2311-02a-liteon.2243174/page-5) | B; author/user reported; reuse not reviewed | Có các ca người dùng đo điện trở hở rồi báo nguồn chạy lại; cũng có ca còn tiếng ồn sau sửa. Mức B với phạm vi xác nhận khác nhau. |
| S28 | [Overclockers UK  Dead Dell 3008WFP monitor](https://forums.overclockers.co.uk/threads/how-to-repair-a-dead-dell-3008wfp-monitor.18460501/) | B; author/user reported; mixed and recurrent outcomes; reuse not reviewed | Ca cộng đồng có kết quả hỗn hợp, gồm chạy lại và tái hỏng nhanh. Giữ từng ca riêng và thời gian theo dõi; chưa thẩm định quyền tái sử dụng. |

## Discovery leads needing review

| ID | Original source | Evidence and access | Next action |
| --- | --- | --- | --- |
| S23 | [Điện Tử Việt Nam  Thảo luận service máy VTB](https://www.dientuvietnam.net/forums/forum/%C4%90i%E1%BB%87n-t%E1%BB%AD-%E1%BB%A9ng-d%E1%BB%A5ng/%C4%90i%E1%BB%87n-t%E1%BB%AD-d%C3%A2n-d%E1%BB%A5ng/%C4%90i%E1%BB%87n-t%E1%BB%AD-truy%E1%BB%81n-h%C3%ACnh/16258-ai-gi%C3%BAp-m%C3%ACnh-m%E1%BB%9F-service-m%C3%A1y-vtb/page2) | C; indexed account, direct access not confirmed; reuse not reviewed | Kinh nghiệm mất tiếng, lỗi quay lại sau hàn và giả thuyết rò ở mạch mute; mức C qua chỉ mục. Chưa xác nhận phép đo và kết quả của ca đang hỏi. |
| S24 | [Badcaps  LiteON PA 2311 02A blown fuse solved](https://www.badcaps.net/forum/troubleshooting-hardware-devices-and-electronics-theory/troubleshooting-power-supplies-and-power-supply-design/79888-liteon-pa-2311-02a-blown-fuse-solved-imac-27?p=3767188) | D; original page blocked (403); reuse not reviewed | Mức D. Đầu mối URL qua liên kết ca gốc; nguồn trả 403. Chưa duyệt nguyên nhân, thao tác và kết quả, không nhập làm ca xác nhận. |
| S25 | [Electronics Repair School  Asus ZenBook not charging](https://www.youtube.com/watch?v=dPxY2p5xl9Q) | D; original video metadata only; reuse not reviewed | Mức D. Xác minh đầu mối video kênh gốc; cần xem và đối chiếu transcript, timestamp, phép đo và kết quả. Chưa gán nguyên nhân linh kiện. |
| S26 | [Learn Electronics Repair  ATX PSU low output voltages LER109](https://www.youtube.com/watch?v=dRuMGGMwiGk) | D; original video metadata only; reuse not reviewed | Mức D. Metadata tự báo đã sửa; chưa duyệt toàn bộ video. Cần xem cả các phần trước và kết quả sau sửa. |

## Technical references

These support implementation and experiment design. They do not independently establish
photo-to-netlist accuracy or a general PINN noise/fault predictor.

| ID | Reference | Intended use and limit | Reuse status |
| --- | --- | --- | --- |
| T01 | [PRISM  PCB Recognition and Intelligent Schematic Mapping](https://github.com/KamMalinski/PRISM) | Baseline bán tự động ảnh hai mặt tới schematic có sửa thủ công. Cần rà giấy phép của phiên bản code trước tái sử dụng. | Check code/data/model license separately before copying or training |
| T02 | [Maliński và Okarma  Vision Based Reconstruction of Electrical Schematics 2026](https://www.mdpi.com/2079-9292/15/14/3125) | 12 fixture tổng hợp và thử chụp thật nhỏ. Xuất schematic nhất quán không đồng nghĩa netlist đúng điện học. | Check code/data/model license separately before copying or training |
| T03 | [University of Florida  FPIC dataset](https://physicaldb.ece.ufl.edu/index.php/fics-pcb-image-collection-fpic/) | 261 ảnh của 93 PCB, nhãn linh kiện và text. Hữu ích nhận diện; không thay ground truth đường nối. Xác minh quyền dữ liệu trước dùng. | Check code/data/model license separately before copying or training |
| T04 | [KiCad  CLI PCB GLB export](https://docs.kicad.org/9.0/en/cli/cli.html) | Có đường xuất GLB cho board đã có CAD. Phải giữ mapping độc lập từ mesh tới linh kiện, chân và net. | Check code/data/model license separately before copying or training |
| T05 | [Three.js  GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) | Nạp glTF cho trình xem web. Hình học không tự mang mô hình hoạt động điện. | Check code/data/model license separately before copying or training |
| T06 | [Three.js  Raycaster](https://threejs.org/docs/pages/Raycaster.html) | Hỗ trợ chọn đối tượng trong 3D để đồng bộ ảnh, schematic, net và thông tin linh kiện. | Check code/data/model license separately before copying or training |
| T07 | [ngspice  Models and model parameters](https://ngspice.sourceforge.io/modelparams.html) | Solver cần netlist, device models, lệnh chạy và đầu ra. Có model thương mại mã hóa không dùng được với ngspice. | Check code/data/model license separately before copying or training |
| T08 | [Wokwi  ngspice wasm build](https://github.com/wokwi/ngspice-wasm) | Bằng chứng khả thi build WASM, cần tự benchmark độ ổn định và tương thích model. Không mặc định là SDK production. | Check code/data/model license separately before copying or training |
| T09 | [Ou và cộng sự  PINN for Parameter Identification Buck Converter 2025](https://arxiv.org/abs/2504.20528) | Nghiên cứu nhận dạng tham số, validation mô phỏng; một số tham số khó ước lượng đáng tin cậy. | Check code/data/model license separately before copying or training |
| T10 | [University of Southern Denmark  KAN PINN electromagnetic PCB simulation 2025](https://portal.findresearcher.sdu.dk/en/publications/modular-meshless-electromagnetic-simulation-using-kan-based-physi/) | Nghiên cứu cấu trúc PCB và đối chiếu solver. Chưa chứng minh suy ra nhiễu board bất kỳ chỉ từ ảnh. | Check code/data/model license separately before copying or training |
| T11 | [Texas Instruments  Hot loops high dvdt and sensitive traces](https://www.ti.com/document-viewer/lit/html/SSZTAE5/GUID-1402DA8B-73DB-44B4-B203-A3AF307A6C45) | Cơ sở phân nhóm nguồn nhiễu, vòng dòng và đường nhạy cho lớp cảnh báo layout. | Check code/data/model license separately before copying or training |
| T12 | [InteractiveHtmlBom  Interactive board and component lookup](https://github.com/openscopeproject/InteractiveHtmlBom) | Tham khảo tương tác linh kiện và dữ liệu board. Là một phần công việc, chưa thay mô phỏng hay chẩn đoán. | Check code/data/model license separately before copying or training |
| T13 | [Texas Instruments  TPS62160 product and simulation models](https://www.ti.com/product/TPS62160) | Ứng viên board nguồn có EVM và model công khai. Kiểm tra model tương thích và quyền phân phối trước chốt board. | Check code/data/model license separately before copying or training |

## Data-rights reference

- **D01 [iFixit  API pricing and AI data rules](https://www.ifixit.com/Developers/Pricing)**: Trang hiện hành yêu cầu license riêng cho training; quy định giới hạn lưu dữ liệu API. Kiểm tra lại điều khoản ở thời điểm tích hợp.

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
