# case.json v1

JSON UTF-8. Hai script chỉ dùng thư viện chuẩn Python 3.10+. Agent đọc ảnh và viết dữ liệu. Mỗi lần chạy dùng thư mục đầu ra mới.

| Trường gốc | Ý nghĩa |
|---|---|
| version, scope, boundary | 1, `whole` hoặc `block`, mô tả tải, kích thích, miền tham chiếu và phần mạch được tính |
| views | Bảng tên mặt → đường dẫn ảnh cục bộ tương đối, ví dụ {"top":"top.jpg"}. report.html nhúng ảnh đã chọn |
| evidence | Bảng ID → {kind,source,detail}. kind là photo, measurement, cad, datasheet, user hoặc assumption. Ghi file/URL và tọa độ ảnh, trang tài liệu, đầu đo hoặc điều kiện kiểm tra |
| parts | Mảng linh kiện vật lý, cổng và phần tử testbench |
| unknowns | Danh sách câu hỏi còn ảnh hưởng mô hình của phạm vi này. Còn câu hỏi thì dừng ở sơ đồ nháp |
| probe, analysis | Tên một net cần xem (null khi chưa xác định). Dùng "op" hoặc {"step_s":1e-6,"stop_s":0.001} |

Mẫu điện trở trong parts (E1, E2, E3 là các ID đã khai báo):

```json
{"ref":"R1","type":"R","evidence":"E1","value":1000,"value_evidence":"E1",
 "location":{"view":"top","box":[0.1,0.3,0.08,0.05]},
 "pins":{"1":{"net":"IN","evidence":"E2"},"2":{"net":"OUT","evidence":"E3"}},"order":["1","2"]}
```

box là [x,y,rộng,cao] theo tỉ lệ ảnh gốc, gốc ở trái trên. Gán bằng chứng độc lập cho linh kiện, trị số và mỗi chân. Net chưa rõ dùng null. Đặt tên net, ref và evidence bằng chữ ASCII bắt đầu bằng chữ cái, sau đó có thể có số và gạch dưới. Net tham chiếu là chuỗi "0". Giữ các miền cách ly khác thành net riêng. Nếu đúng là chân NC theo tài liệu, ghi net riêng như NC_U3_7 và dẫn cả chứng cứ trên bo lẫn datasheet. Chân còn nghi ngờ phải dùng null.

| type | Thông số và thứ tự chân |
|---|---|
| R, C, L | value dương, lần lượt Ω, F, H. Ghi pad vật lý theo order |
| V, I | value là DC volt hoặc ampere. order từ cực dương sang âm. Tùy chọn pulse = [low,high,delay,rise,fall,width,period], thời gian bằng giây |
| D, Q, M | model, library và model_evidence. Thứ tự A/K, C/B/E, D/G/S/B. Dùng X nếu biến thể yêu cầu nhiều chân khác |
| X | Subcircuit có model, local library và model_evidence. order theo chính xác dòng .SUBCKT, gồm cả chân nguồn |
| port | Đầu nối, pad hoặc điểm đo lý tưởng. Có điện áp nút. Dòng tại một pad đơn lẻ chỉ xác định được khi có nhánh tải |
| unknown | Giữ phần tử chưa nhận dạng trong BOM và bản đồ chân |

Mỗi pin vật lý của phần tử mô phỏng xuất hiện đúng một lần trong order. Nếu model thiếu chân, cần wrapper .SUBCKT với ánh xạ và hành vi của chân bổ sung được giải thích. Cho ổ cắm có nhiều tiếp điểm, tách từng nhánh tải ngoài khi cần dòng qua từng tiếp điểm. Nếu bắt buộc mô phỏng điện trở tiếp xúc, đưa trở kháng đó vào model.

Thư viện .lib nằm cạnh case.json, tên đơn giản ví dụ opamp.lib. Chuẩn bị bản đã kiểm tra, tự chứa các định nghĩa cần thiết. Kiểm tra bằng chứng model khớp đúng linh kiện, phiên bản, thứ tự chân và quyền sử dụng trước khi đóng gói. Chỉ thực thi deck/thư viện đã đọc, gồm các lệnh điều khiển và file lồng nhau.

Tùy chọn location và views rất quan trọng khi có ảnh. Với testbench ngoài bo có thể bỏ location. Đánh dấu mọi giá trị giả định bằng kind=assumption, ghi căn cứ và khoảng quét trong detail. Nếu giả định còn quyết định topology, giữ trong unknowns của case chính và chạy các case giả thuyết riêng.

Gắn "external": true cho nguồn, tải và phần tử testbench ngoài bo. status.json thống kê riêng chân trên bo và tổng số chân gồm testbench.
