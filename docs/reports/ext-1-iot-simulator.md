# Mở rộng 1: IoT Simulator (ESP32 + PlatformIO + Wokwi for VS Code)

> Tài liệu ghi nhận kết quả xây dựng và chạy mô phỏng phần cứng ESP32 kết nối end-to-end với Backend Garden IoT System qua HiveMQ Broker.

## 1. Phạm vi đã triển khai (`iot-simulator/`)
- Khởi tạo project PlatformIO (`esp32dev`, Arduino framework) tích hợp Wokwi Simulator ngay trong VS Code (`platformio.ini`, `wokwi.toml`, `diagram.json`, `src/main.cpp`).
- Lắp mạch ảo trên Wokwi:
  - 1 board `ESP32 DevKit v4` kết nối Wi-Fi ảo `Wokwi-GUEST`.
  - 1 cảm biến `DHT22` nối **GPIO 15** đọc nhiệt độ và độ ẩm.
  - 3 đèn LED (**Đỏ** GPIO 25, **Vàng** GPIO 26, **Xanh** GPIO 27) kèm điện trở 220Ω.
- Triển khai firmware giao tiếp MQTT hai chiều (`PubSubClient` với `setBufferSize(512)` + `ArduinoJson` + `DHT`):
  - **Telemetry (mỗi 5s):** publish JSON `{ "temperature", "humidity" }` lên `garden-iot-yootek-diennguyen/devices/esp32-demo-01/telemetry`.
  - **LED Control:** subscribe `garden-iot-yootek-diennguyen/devices/esp32-demo-01/commands` và cập nhật trạng thái 3 đèn LED vật lý trên mạch ảo.
- **Nhận xét:** Wokwi cho phép kéo thanh trượt DHT22 trực tiếp để thay đổi nhiệt độ/độ ẩm theo ý muốn (rất thuận tiện khi demo và test ngưỡng cảnh báo), tuy nhiên dữ liệu giữ cố định khi không tương tác (có thể bổ sung script Python/Node sinh dữ liệu ngẫu nhiên nếu cần stress-test tự động).

---

## 2. Minh chứng kiểm thử End-to-End

#### Hình 1. Mạch ảo ESP32 + DHT22 + 3 LED đang chạy trên Wokwi Simulator trong VS Code
![Wokwi ESP32 circuit](../screenshots/ext-1-iot-simulator/01-wokwi-esp32-circuit.png)

#### Hình 2. MQTTX xác nhận nhận luồng dữ liệu telemetry liên tục khi kéo thanh trượt DHT22
![MQTTX telemetry stream](../screenshots/ext-1-iot-simulator/02-mqttx-telemetry-stream.png)

#### Hình 3. Terminal Backend NestJS tự động lưu PostgreSQL và broadcast vào room Socket.IO
![Backend MQTT and WS logs](../screenshots/ext-1-iot-simulator/03-backend-mqtt-ws-logs.png)

#### Hình 4. Postman Socket.IO nhận chuỗi bản tin `telemetry` realtime từ ESP32 Wokwi
![Postman Socket.IO realtime](../screenshots/ext-1-iot-simulator/04-postman-socketio-realtime.png)

---

## 3. Kết luận Mở rộng 1
- Hoàn thành luồng mô phỏng thiết bị IoT thực tế end-to-end: `ESP32 (Wokwi) ↔ HiveMQ Broker ↔ NestJS Backend ↔ PostgreSQL + Socket.IO`.
- Sẵn sàng chuyển sang **Mở rộng 2: React + TypeScript Frontend**.
