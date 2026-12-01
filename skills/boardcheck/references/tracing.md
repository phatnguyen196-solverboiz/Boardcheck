# Từ ảnh đến chân và net

Ghi tên ảnh gốc, mặt, hướng connector và độ phân giải. Cắt vùng phóng to để đọc marking nhưng lưu tọa độ tương đối về ảnh gốc. Khi ghép mặt đáy, thử phép phản chiếu đúng trục rồi căn bằng các lỗ xuyên bất đối xứng. Với ảnh phối cảnh, chọn ít nhất bốn mốc không thẳng hàng cho phép biến đổi phối cảnh. Kiểm tra lại bằng một mốc độc lập. Khi sai số gần bằng khoảng cách giữa hai pad, giữ cặp via chưa xác định.

Lần từ chân linh kiện đến mép pad, đoạn đồng, via và pad đích. Hai đường ở cùng vị trí chiếu trên hai lớp chỉ nối nếu có bằng chứng về chuyển lớp. Ghi chỗ đường chạy mất dưới IC hoặc plane. Màu solder mask, khoảng cách gần nhau và sơ đồ ứng dụng trong datasheet chỉ gợi ý nơi kiểm tra. Chỉ gộp các miền GND/AGND/chassis khi có bằng chứng. Điện trở jumper và cầu chì vẫn là linh kiện nếu cần tính dòng qua chúng.

Ghi nguyên văn marking và chiều đọc. Kiểm tra mã SMD với package, logo và datasheet của đúng biến thể. Đánh số tạm chân linh kiện chưa rõ theo ảnh và giữ ánh xạ khi xác định pinout. Tụ gốm không ghi trị số có thể cần BOM hoặc đo ngoài ảnh hưởng mạch song song. Ghi riêng giá trị danh định, phép đo và giá trị dùng trong mô hình.

Ưu tiên yêu cầu có thể giải quyết một nhánh quyết định, ví dụ “ảnh nét mặt dưới ngay giữa U2.3 và via cạnh R7” hoặc “khi đã ngắt nguồn và xả tụ, đo điện trở giữa hai pad này”. Ghi các đường song song có thể làm phép đo thông mạch khó diễn giải.

Quy trình căn ảnh và kiểm lại tương ứng pad/via dựa trên nghiên cứu dùng cặp ảnh PCB. [Maliński & Okarma, Electronics](https://doi.org/10.3390/electronics15143125)
