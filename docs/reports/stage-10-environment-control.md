# Giai đoạn 10: `EnvironmentControlModule` (Điều khiển LED qua REST API → MQTT)

> Tài liệu ghi nhận kết quả triển khai và kiểm thử luồng điều khiển IoT hai chiều (`Postman → NestJS → HiveMQ Broker → MQTTX`).

## 1. Phạm vi đã triển khai
- Xây dựng `EnvironmentControlModule` (`src/environment-control/`):
  - `POST /environment-control/devices/:deviceId/leds` (`202 Accepted`):
    - Validate đầu vào bằng Zod (`red`, `yellow`, `green` nhận `'ON' | 'OFF'`, yêu cầu ít nhất 1 đèn).
    - Kiểm tra quyền sở hữu thiết bị qua `DevicesService.assertDeviceAccess()` (`404` nếu không tồn tại, `403` nếu không phải chủ vườn / `ADMIN`).
    - Publish JSON command (kèm `gardenId`, `deviceId`, `deviceIdentifier`, `userId`, `leds`, `issuedAt`) xuống MQTT topic `<MQTT_TOPIC_PREFIX>/devices/<deviceIdentifier>/commands` (QoS 1) qua `MqttService.publishCommand()`.
- Bổ sung Folder **`08 - Environment Control` (9 requests)** vào `postman/garden-iot.postman_collection.json`.

---

## 2. Kết quả kiểm thử

### 2.1. Kiểm thử hồi quy toàn hệ thống (Postman Collection Runner — 8 Folders)
- **Phạm vi chạy:** Toàn bộ 8 folders (`01 - Auth & Users` → `08 - Environment Control`) = **137 requests / 183 assertions**.
- **Kết quả:** **183/183 Passed**, **0 Failed**, **0 Errors** (thời gian chạy `8s 293ms`, trung bình `22 ms/request`).

#### Hình 1. Kết quả Postman Collection Runner — 183/183 Tests Passed
![Postman Collection Runner Summary](../screenshots/stage-10-environment-control/01-postman-runner-summary.png)

### 2.2. Kiểm thử luồng điều khiển thực tế (Postman → HiveMQ → MQTTX)
- Gọi `POST /environment-control/devices/<deviceId>/leds` với `{ "red": "ON", "yellow": "OFF", "green": "ON" }` → trả về `202 Accepted`.
- MQTTX đang subscribe `<prefix>/devices/esp32-demo-01/commands` nhận ngay bản tin JSON command hoàn chỉnh.

#### Hình 2. Postman gọi API điều khiển LED trả về `202 Accepted`
![Postman LED command accepted](../screenshots/stage-10-environment-control/02-postman-led-command-accepted.png)

#### Hình 3. MQTTX nhận bản tin command điều khiển 3 đèn LED từ HiveMQ Broker
![MQTTX command received](../screenshots/stage-10-environment-control/03-mqttx-command-received.png)

---

## 3. Kết luận Giai đoạn 10
- Hoàn thành trọn vẹn toàn bộ 10 giai đoạn chức năng cốt lõi của Backend (từ Auth/RBAC, CRUD vườn/rau/giá/bán hàng/doanh thu cho tới thiết bị IoT, MQTT hai chiều và WebSocket realtime).
- Sẵn sàng bước vào **Giai đoạn 11: Hoàn thiện hệ thống (Swagger OpenAPI, Logging, Error Handling & Unit Testing)**.
