# Giai đoạn 5: `SalesModule` (Giao dịch bán hàng an toàn với Transaction & Snapshot)

> Tài liệu ghi nhận kết quả triển khai và kiểm thử hồi quy tự động bằng Postman Collection Runner.

## 1. Phạm vi đã triển khai
- Xây dựng `SalesModule` (`src/sales/`):
  - `POST /sales` (`201 Created`): tạo giao dịch bán hàng gồm một hoặc nhiều `SaleItem` trong cùng `prisma.$transaction`:
    - Validate đầu vào bằng Zod (`items` tối thiểu 1 phần tử, không trùng `vegetableId`, `quantity > 0`, hỗ trợ `soldAt` ISO datetime tùy chọn).
    - Kiểm tra quyền sở hữu Garden qua `GardensService.assertGardenAccess`.
    - Kiểm tra từng `Vegetable` tồn tại (`404`), thuộc đúng `gardenId` (`400`) và còn đủ tồn kho (`quantity <= quantityImported - quantitySold`, sai → `400`).
    - Tính `totalAmount` chính xác bằng `Prisma.Decimal` (tránh sai số dấu phẩy động JS), tăng `quantitySold` và lưu snapshot `gardenName`, `vegetableName`, `unitPrice`.
    - Đảm bảo **atomic rollback**: nếu bất kỳ item nào thất bại, toàn bộ thay đổi tồn kho trước đó được hoàn tác hoàn toàn.
  - `GET /sales` (`200 OK`): hỗ trợ lọc theo `?gardenId`, `?from`, `?to` và phân quyền `USER` / `ADMIN`.
  - `GET /sales/:id` (`200 OK`): xem chi tiết giao dịch kèm `items` với kiểm tra quyền truy cập.
- Bổ sung Folder **`04 - Sales` (20 requests)** vào `postman/garden-iot.postman_collection.json`, bao gồm test atomic rollback, price snapshot và bảo toàn lịch sử `Sale` khi xóa `Garden` (`ON DELETE SET NULL`).

---

## 2. Kết quả kiểm thử hồi quy tự động (Postman Collection Runner)

- **Phạm vi chạy:** `01 - Auth & Users` (12) + `02 - Gardens` (19) + `03 - Vegetables` (24) + `04 - Sales` (20) = **75 requests / 104 assertions**.
- **Kết quả:** **104/104 Passed**, **0 Failed**, **0 Errors** (thời gian chạy `6s 61ms`, trung bình `29 ms/request`).

### Minh chứng kiểm thử (Screenshot)

#### Hình 1. Kết quả Postman Collection Runner — 104/104 Tests Passed
![Postman Collection Runner Summary](../screenshots/stage-5-sales/01-postman-runner-summary.png)

---

## 3. Kết luận Giai đoạn 5
- Hoàn thiện nghiệp vụ bán hàng nhiều mặt hàng đảm bảo tính nguyên tử (ACID transaction), nhất quán tồn kho và bảo toàn dữ liệu lịch sử tài chính.
- Sẵn sàng chuyển sang **Giai đoạn 6: `RevenueModule`**.
