# Giai đoạn 3: `GardensModule` (CRUD Garden & Resource Ownership)

> Tài liệu ghi nhận kết quả triển khai và kiểm thử tự động bằng Postman Collection Runner.

## 1. Phạm vi đã triển khai
- Tạo `uuidSchema` dùng chung tại `src/common/schemas/uuid.schema.ts` để validate các route parameter `:id` kiểu UUID ngay ở tầng pipe.
- Xây dựng `GardensModule` (`src/gardens/`):
  - `POST /gardens` (`201 Created`): `USER` chỉ tạo được cho chính mình; `ADMIN` có thể chỉ định `ownerId` (kiểm tra tồn tại → `404` nếu không có).
  - `GET /gardens` (`200 OK`): `USER` chỉ thấy danh sách Garden mình sở hữu; `ADMIN` thấy toàn bộ Garden.
  - `GET /gardens/:id` (`200 OK`): Kiểm tra tồn tại (`404`) và quyền sở hữu (`owner` hoặc `ADMIN`, sai → `403`).
  - `PUT /gardens/:id` (`200 OK`): Cập nhật thông tin Garden với kiểm tra ownership tương tự.
  - `DELETE /gardens/:id` (`204 No Content`): Xóa Garden với kiểm tra ownership tương tự.
  - Export `GardensService.assertGardenAccess(gardenId, currentUser)` để tái sử dụng cho `VegetablesModule`, `SalesModule`, `DevicesModule`, `EnvironmentControlModule`.
- Thiết lập quy trình kiểm thử API tự động với Postman Collection & Environment lưu trong `postman/`:
  - `postman/garden-iot.postman_collection.json`
  - `postman/local.postman_environment.json`

---

## 2. Kết quả kiểm thử tự động (Postman Collection Runner)

- **Phạm vi chạy:** Toàn bộ `01 - Auth & Users` (12 requests) + `02 - Gardens` (19 requests) = **31 requests / 44 assertions**.
- **Kết quả:** **44/44 Passed**, **0 Failed**, **0 Errors** (thời gian chạy `4s 756ms`, trung bình `60 ms/request`).
- **Tính lặp lại (Idempotent):** Bộ test tự sinh email động theo timestamp cho các tài khoản test và tự dọn dữ liệu Garden sau khi chạy xong.

### Minh chứng kiểm thử (Screenshot)

#### Hình 1. Kết quả Postman Collection Runner — 44/44 Tests Passed
![Postman Collection Runner Summary](../screenshots/stage-3-gardens/01-postman-runner-summary.png)

---

## 3. Kết luận Giai đoạn 3
- Hoàn thiện CRUD và phân quyền sở hữu tài nguyên cho `GardensModule`.
- Thiết lập thành công bộ regression test tự động bằng Postman để kiểm tra hồi quy cho toàn bộ các giai đoạn tiếp theo.
- Sẵn sàng chuyển sang **Giai đoạn 4: `VegetablesModule`**.
