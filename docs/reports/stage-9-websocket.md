# Giai đoạn 9: `WebSocketModule` (`RealtimeModule` — Telemetry Realtime)

> Tài liệu ghi nhận kết quả triển khai, kinh nghiệm xử lý kỹ thuật và kiểm thử luồng realtime `MQTTX → HiveMQ → NestJS → Socket.IO → Postman`.

## 1. Phạm vi đã triển khai
- Tích hợp `@nestjs/websockets`, `@nestjs/platform-socket.io`, `socket.io`.
- Export `JwtModule` từ `AuthModule` để `RealtimeGateway` tái sử dụng `JwtService`.
- Xây dựng `RealtimeModule` & `RealtimeGateway` (`src/realtime/`):
  - Namespace `/realtime` với xác thực JWT ngay tại `handleConnection()` (hỗ trợ `handshake.auth.token`, header `Authorization: Bearer ...`, hoặc query `token`), đối chiếu user từ `UsersService.findById()`. Client không hợp lệ bị `disconnect(true)` ngay lập tức.
  - Event `subscribe_garden` / `unsubscribe_garden`: validate UUID và kiểm tra quyền sở hữu qua `GardensService.assertGardenAccess()` trước khi cho phép join room `garden:<gardenId>`.
  - Lắng nghe sự kiện nội bộ `@OnEvent('sensor.data.recorded')` từ `SensorDataService` và chỉ broadcast `telemetry` tới đúng room `garden:<gardenId>`.
- **Kinh nghiệm kỹ thuật ghi nhận (NestJS `APP_GUARD` & `ExecutionContext`):**
  - Global `APP_GUARD` (`JwtAuthGuard`, `RolesGuard`) mặc định chạy cho mọi loại context (`http`, `ws`, `rpc`), gây lỗi đọc `req.headers.authorization` khi handler WebSocket thực thi.
  - Đã xử lý chuẩn bằng `if (context.getType() !== 'http') return true;` trong cả hai Global Guard vì WebSocket tự quản lý xác thực và phân quyền theo room.

---

## 2. Kết quả kiểm thử (Postman Socket.IO + MQTTX)

| STT | Kịch bản kiểm thử | Kết quả thực tế | Đánh giá |
| :-: | :--- | :--- | :--- |
| 1 | Kết nối không có header `Authorization` | Server chủ động ngắt kết nối ngay lập tức (`IO server disconnect`) | Đạt |
| 2 | Tài khoản khác gửi `subscribe_garden` vào vườn không sở hữu | Trả ACK `{"ok": false, "error": "You do not have access to this garden"}`, không được join room | Đạt |
| 3 | Chủ vườn gửi `subscribe_garden` hợp lệ | Trả ACK `{"ok": true, "gardenId": "...", "room": "garden:..."}` | Đạt |
| 4 | Publish telemetry từ MQTTX (`temp=26.1, hum=59.3`) | Server lưu DB và đẩy event `telemetry` realtime tới Postman ngay lập tức | Đạt |

### Minh chứng kiểm thử (Screenshots)

#### Hình 1. Chủ vườn subscribe thành công và nhận dữ liệu `telemetry` realtime từ MQTTX
![WS telemetry received](../screenshots/stage-9-websocket/01-ws-telemetry-received.png)

#### Hình 2. Kết nối WebSocket không có token bị server ngắt kết nối ngay lập tức
![WS unauthenticated disconnect](../screenshots/stage-9-websocket/02-ws-unauthenticated-disconnect.png)

#### Hình 3. Terminal log server ghi nhận đầy đủ luồng kết nối, join room, broadcast & ngắt kết nối
![Server WS logs](../screenshots/stage-9-websocket/03-server-ws-logs.png)

#### Hình 4. Tài khoản khác cố subscribe vào vườn không thuộc quyền sở hữu bị từ chối
![WS subscribe forbidden](../screenshots/stage-9-websocket/04-ws-subscribe-forbidden.png)

---

## 3. Kết luận Giai đoạn 9
- Hoàn thiện luồng dữ liệu cảm biến realtime có xác thực JWT và cô lập theo phòng (`garden:<gardenId>`).
- Sẵn sàng chuyển sang **Giai đoạn 10: `EnvironmentControlModule`** (điều khiển 3 đèn LED qua REST API → MQTT Command).
