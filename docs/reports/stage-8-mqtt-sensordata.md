# Giai đoạn 8: `SensorDataModule` & `MqttModule` (MQTT Telemetry & Persistence)

> Tài liệu ghi nhận kết quả triển khai và kiểm thử luồng IoT end-to-end (MQTTX → HiveMQ Broker → NestJS → PostgreSQL → REST API).

## 1. Phạm vi đã triển khai
- Mở rộng cấu hình `.env` và `env.validation.ts` với `MQTT_ENABLED`, `MQTT_BROKER_URL`, `MQTT_TOPIC_PREFIX`.
- Tích hợp `@nestjs/event-emitter` (`EventEmitterModule.forRoot()`) để tách rời tầng thu nhận dữ liệu (`SensorDataModule`) và tầng realtime (`WebSocketModule` ở Giai đoạn 9).
- Xây dựng `SensorDataModule` (`src/sensor-data/`):
  - `ingestTelemetry()`: đối chiếu thiết bị đã đăng ký qua `DevicesService.findByIdentifier()`, lưu `SensorData` vào PostgreSQL và phát sự kiện `sensor.data.recorded`.
  - `GET /sensor-data` (`200 OK`): lịch sử dữ liệu cảm biến hỗ trợ `?gardenId`, `?deviceId`, `?from`, `?to`, `?limit`.
  - `GET /sensor-data/latest` (`200 OK`): bản ghi cảm biến gần nhất của thiết bị/khu vườn.
  - `GET /sensor-data/stats` (`200 OK`): thống kê `avg` / `min` / `max` nhiệt độ và độ ẩm (mặc định 24 giờ gần nhất).
- Xây dựng `MqttModule` (`src/mqtt/`):
  - Kết nối HiveMQ Broker bằng `mqtt` (MQTT.js), subscribe wildcard `<MQTT_TOPIC_PREFIX>/devices/+/telemetry` (QoS 1).
  - Validate JSON payload bằng Zod (`telemetryPayloadSchema`, chặn `humidity` ngoài `[0, 100]` và JSON lỗi).
  - Cung cấp sẵn `publishCommand()` cho Giai đoạn 10 (điều khiển LED).
- Bổ sung Folder **`07 - SensorData (REST)` (11 requests)** vào `postman/garden-iot.postman_collection.json`.

---

## 2. Kết quả kiểm thử

### 2.1. Kiểm thử hồi quy REST API (Postman Collection Runner)
- **Phạm vi chạy:** 7 folders (`01 - Auth & Users` → `07 - SensorData (REST)`) = **128 requests / 172 assertions**.
- **Kết quả:** **172/172 Passed**, **0 Failed**, **0 Errors** (thời gian chạy `7s 335ms`, trung bình `18 ms/request`).

#### Hình 1. Kết quả Postman Collection Runner — 172/172 Tests Passed
![Postman Collection Runner Summary](../screenshots/stage-8-mqtt-sensordata/01-postman-runner-summary.png)

### 2.2. Kiểm thử luồng IoT thực tế (MQTTX → HiveMQ → NestJS → PostgreSQL)
- Gửi 4 bản tin từ MQTTX lên `broker.hivemq.com:1883`:
  1. `esp32-demo-01`: `{"temperature": 28.5, "humidity": 65.0}` → **Lưu thành công**.
  2. `esp32-demo-01`: `{"temperature": 30.5, "humidity": 75.0}` → **Lưu thành công**.
  3. `esp32-demo-01`: `{"temperature": 28.5, "humidity": 150}` → **Bị chặn bởi Zod validation** (`Humidity must be between 0 and 100`).
  4. `unknown-device`: `{"temperature": 25.0, "humidity": 50.0}` → **Bị từ chối** (`Ignored telemetry from unregistered device`).
- Truy vấn `GET /sensor-data/stats?deviceId=...` trả về chính xác `count: 2`, `temperature.avg: "29.50"`, `humidity.avg: "70.00"`.

#### Hình 2. Log NestJS Server kết nối MQTT và xử lý đủ 4 kịch bản telemetry
![Server MQTT logs](../screenshots/stage-8-mqtt-sensordata/02-server-mqtt-logs.png)

#### Hình 3. MQTTX publish 4 bản tin telemetry lên HiveMQ Broker
![MQTTX publish messages](../screenshots/stage-8-mqtt-sensordata/03-mqttx-publish-messages.png)

#### Hình 4. Postman xác nhận `GET /sensor-data/stats` với đúng 2 bản ghi hợp lệ
![Postman sensor stats](../screenshots/stage-8-mqtt-sensordata/04-postman-sensor-stats.png)

---

## 3. Kết luận Giai đoạn 8
- Hoàn thiện luồng thu nhận, kiểm tra hợp lệ và lưu trữ dữ liệu cảm biến qua giao thức MQTT.
- Sẵn sàng chuyển sang **Giai đoạn 9: `WebSocketModule`** để đẩy dữ liệu realtime tới client ngay khi sự kiện `sensor.data.recorded` được phát ra.
