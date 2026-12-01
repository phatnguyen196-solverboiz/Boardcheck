# Boardcheck

Skill cho agent có thị giác để đọc ảnh PCB, dựng sơ đồ đến từng chân và mô phỏng bằng ngspice. Trong báo cáo HTML, bấm linh kiện trên ảnh bo hoặc chọn REF, chọn hai chân để xem hiệu điện thế, dòng đi vào chân và công suất tức thời của linh kiện. Thanh thời gian cho phép đọc giá trị tại từng mẫu.

## Dùng với agent

Chép nguyên thư mục [skills/boardcheck](skills/boardcheck) vào thư mục skills của agent. Với Codex, có thể đặt tại `~/.agents/skills/boardcheck` hoặc `.agents/skills/boardcheck` trong dự án. Cũng có thể yêu cầu agent mở trực tiếp [SKILL.md](skills/boardcheck/SKILL.md) trong checkout này.

> Dùng $boardcheck dựng lại mạch từ hai ảnh mặt trên và mặt dưới. Nguồn vào 5 V, đầu ra có tải 1 kΩ. Cho tôi sơ đồ, dạng sóng ở từng chân, dòng và công suất từng linh kiện. Đánh dấu các đường nối cần đo thêm.

Agent đọc trực tiếp ảnh đính kèm. Python xử lý bảng chân–net do agent lập. Cần Python 3.10+ để xuất sơ đồ và ngspice để tính tín hiệu. [Tải ngspice](https://ngspice.sourceforge.io/download.html)

## Chạy mạch mẫu

Từ gốc repository, chạy lệnh sau với một thư mục kết quả mới.

```sh
python skills/boardcheck/scripts/simulate.py examples/divider/case.json runs/divider
```

Nếu ngspice nằm ngoài PATH, thêm `--ngspice "đường/dẫn/đến/ngspice"`. Mở `runs/divider/report.html` trong trình duyệt. Mạch mẫu dùng ảnh minh họa một mặt, R1 = 1 kΩ và R2 = 2 kΩ, kích bằng xung 0–3 V. Ở đoạn xung cao, OUT đạt 2 V, dòng qua mỗi điện trở 1 mA, R1 tiêu tán 1 mW và R2 tiêu tán 2 mW.

| Tệp | Dùng để |
|---|---|
| case.json và ảnh đầu vào | Sửa bằng chứng, vị trí và giả định trước khi chạy lại |
| schematic.svg, connectivity.mmd | Đọc sơ đồ ký hiệu theo nhãn net và kiểm tra quan hệ giữa từng chân với net |
| bom.csv, pins.csv, status.json | Kiểm kê linh kiện và kiểm tra độ phủ, chân thiếu và trạng thái chạy |
| board.cir, probes.json | Kiểm tra netlist, thứ tự chân mô hình và ánh xạ đầu dò |
| board.raw, ngspice.log, signals.csv | Xem dữ liệu gốc, log và số liệu theo từng mẫu |
| report.html | Xem ảnh và đồ thị tương tác ngoại tuyến |

Case còn nút bị che hoặc thiếu trị số vẫn xuất được sơ đồ, bảng chân và báo cáo. Agent có thể tạo case riêng cho khối đã biết đủ nguồn và tải. Với MCU, bo nhiều lớp và IC đặc thù, mức mô phỏng toàn bo phụ thuộc vào thông tin đường nối, model linh kiện và hành vi firmware có được.

Các phân tích tích hợp gồm DC và transient. Bộ sinh deck hỗ trợ R/L/C, nguồn V/I, diode, BJT, MOSFET và subcircuit. Tài liệu của skill giải thích cách đưa mô hình hãng vào và cách chọn dạng kích. [Định dạng case](skills/boardcheck/references/case.md) · [Quy trình mô phỏng](skills/boardcheck/references/simulation.md)

## Kiểm thử

```sh
python -m unittest discover -s tests -v
```

Bộ kiểm thử so sánh kết quả SPICE với nghiệm giải tích và kiểm tra trường hợp thiếu dữ liệu. Mạch minh họa tổng hợp phục vụ kiểm thử phần mềm. Độ chính xác nhận dạng trên ảnh chụp bo thật cần được đánh giá riêng.
