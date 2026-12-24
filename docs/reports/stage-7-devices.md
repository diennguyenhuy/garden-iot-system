# Giai đoạn 7: `DevicesModule` (Đăng ký & Quản lý Thiết bị IoT)

> Tài liệu ghi nhận kết quả triển khai và kiểm thử hồi quy tự động bằng Postman Collection Runner.

## 1. Phạm vi đã triển khai
- Xây dựng `DevicesModule` (`src/devices/`):
  - `POST /devices` (`201 Created`): đăng ký `IoTDevice` gắn với `gardenId`, kiểm tra quyền sở hữu vườn qua `GardensService.assertGardenAccess`, validate `deviceIdentifier` an toàn cho MQTT topic (`^[a-zA-Z0-9._-]+$`), bắt lỗi trùng `deviceIdentifier` (`P2002`) → `409 Conflict`.
  - `GET /devices` (`200 OK`): hỗ trợ lọc `?gardenId=<uuid>` và phân quyền `USER` / `ADMIN`.
  - `GET /devices/:id` (`200 OK`): xem chi tiết thiết bị kèm thông tin vườn và `_count.sensorData`.
  - `PUT /devices/:id` (`200 OK`): đổi tên `deviceIdentifier` hoặc chuyển thiết bị sang vườn khác (kiểm tra quyền sở hữu trên cả vườn cũ và vườn mới).
  - `DELETE /devices/:id` (`204 No Content`): xóa thiết bị (dữ liệu cảm biến lịch sử `SensorData` vẫn được bảo toàn nhờ `ON DELETE SET NULL` + snapshot `deviceIdentifier`).
  - Export `DevicesService.findByIdentifier()` và `DevicesService.assertDeviceAccess()` để phục vụ `MqttModule`, `SensorDataModule` và `EnvironmentControlModule`.
- Bổ sung Folder **`06 - Devices` (23 requests)** vào `postman/garden-iot.postman_collection.json`.

---

## 2. Kết quả kiểm thử hồi quy tự động (Postman Collection Runner)

- **Phạm vi chạy:** 6 folders (`01 - Auth & Users` → `06 - Devices`) = **117 requests / 159 assertions**.
- **Kết quả:** **159/159 Passed**, **0 Failed**, **0 Errors** (thời gian chạy `8s 187ms`, trung bình `24 ms/request`).

### Minh chứng kiểm thử (Screenshot)

#### Hình 1. Kết quả Postman Collection Runner — 159/159 Tests Passed
![Postman Collection Runner Summary](../screenshots/stage-7-devices/01-postman-runner-summary.png)

---

## 3. Kết luận Giai đoạn 7
- Hoàn thiện quản lý vòng đời thiết bị IoT với định danh an toàn cho MQTT topic.
- Sẵn sàng chuyển sang **Giai đoạn 8: `SensorDataModule` & `MqttModule`**.
