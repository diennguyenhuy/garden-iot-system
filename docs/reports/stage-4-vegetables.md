# Giai đoạn 4: `VegetablesModule` (CRUD, Tồn kho & Lịch sử giá)

> Tài liệu ghi nhận kết quả triển khai và kiểm thử hồi quy tự động bằng Postman Collection Runner.

## 1. Phạm vi đã triển khai
- Xây dựng `VegetablesModule` (`src/vegetables/`):
  - `POST /vegetables` (`201 Created`): kiểm tra quyền sở hữu Garden qua `GardensService.assertGardenAccess`, đồng thời tạo `Vegetable` và bản ghi `VegetablePrice` đầu tiên trong cùng `prisma.$transaction`.
  - `GET /vegetables` (`200 OK`): hỗ trợ lọc theo `?gardenId=<uuid>` và phân quyền `USER` (chỉ thấy rau thuộc vườn mình) / `ADMIN` (thấy tất cả).
  - `GET /vegetables/:id` (`200 OK`): xem chi tiết rau với kiểm tra quyền sở hữu.
  - `PUT /vegetables/:id` (`200 OK`): cập nhật tên, `quantityImported`, `quantitySold`; chặn bán vượt tồn kho (`quantitySold > quantityImported` → `400 Bad Request`).
  - `DELETE /vegetables/:id` (`204 No Content`): xóa rau (bảo toàn lịch sử `VegetablePrice` và `SaleItem` nhờ `ON DELETE SET NULL` + snapshot `vegetableName`).
  - `GET /vegetables/:id/price` (`200 OK`): trả giá hiện tại và toàn bộ lịch sử giá sắp xếp mới nhất trước.
  - `POST /vegetables/:id/price` & `PUT /vegetables/:id/price` (`200 OK`): đóng bản ghi giá đang hiệu lực (`effectiveTo > effectiveFrom`, thỏa mãn SQL `CHECK` constraint), tạo bản ghi lịch sử giá mới và cập nhật `sellingPrice` trong cùng `prisma.$transaction`.
- Bổ sung Folder **`03 - Vegetables` (24 requests)** vào bộ Postman Collection (`postman/garden-iot.postman_collection.json`).

---

## 2. Kết quả kiểm thử hồi quy tự động (Postman Collection Runner)

- **Phạm vi chạy:** `01 - Auth & Users` (12) + `02 - Gardens` (19) + `03 - Vegetables` (24) = **55 requests / 78 assertions**.
- **Kết quả:** **78/78 Passed**, **0 Failed**, **0 Errors** (thời gian chạy `10s 122ms`, trung bình `83 ms/request`).

### Minh chứng kiểm thử (Screenshot)

#### Hình 1. Kết quả Postman Collection Runner — 78/78 Tests Passed
![Postman Collection Runner Summary](../screenshots/stage-4-vegetables/01-postman-runner-summary.png)

---

## 3. Kết luận Giai đoạn 4
- Hoàn thiện quản lý rau, ràng buộc tồn kho và lịch sử giá nhất quán bằng transaction.
- Bộ regression test tự động đảm bảo toàn bộ 3 module đầu tiên (`Auth/Users`, `Gardens`, `Vegetables`) hoạt động ổn định cùng nhau.
- Sẵn sàng chuyển sang **Giai đoạn 5: `SalesModule`**.
