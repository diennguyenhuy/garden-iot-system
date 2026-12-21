# Giai đoạn 6: `RevenueModule` (Thống kê doanh thu theo thời gian & theo Garden)

> Tài liệu ghi nhận kết quả triển khai và kiểm thử hồi quy tự động bằng Postman Collection Runner.

## 1. Phạm vi đã triển khai
- Xây dựng `RevenueModule` (`src/revenue/`):
  - `GET /revenue/summary` (`200 OK`): tính tổng doanh thu và số giao dịch bằng `prisma.sale.aggregate` theo `period` (`day` | `week` | `month`), ngày tham chiếu `date` và `gardenId` tùy chọn.
  - `GET /revenue/breakdown` (`200 OK`): truy vấn chuỗi thời gian bằng PostgreSQL `DATE_TRUNC` qua `prisma.$queryRaw` an toàn tham số (`Prisma.sql` / `Prisma.join`), phục vụ biểu đồ doanh thu trên frontend.
  - `GET /revenue/by-garden` (`200 OK`): tổng hợp doanh thu theo từng Garden (bảo toàn tên vườn lịch sử `garden_name` cho `ADMIN`), áp dụng phân quyền `USER` / `ADMIN`.
- Bổ sung Folder **`05 - Revenue` (19 requests)** vào `postman/garden-iot.postman_collection.json`.

---

## 2. Kết quả kiểm thử hồi quy tự động (Postman Collection Runner)

- **Phạm vi chạy:** `01 - Auth & Users` (12) + `02 - Gardens` (19) + `03 - Vegetables` (24) + `04 - Sales` (20) + `05 - Revenue` (19) = **94 requests / 130 assertions**.
- **Kết quả:** **130/130 Passed**, **0 Failed**, **0 Errors** (thời gian chạy `13s 868ms`, trung bình `30 ms/request`).

### Minh chứng kiểm thử (Screenshot)

#### Hình 1. Kết quả Postman Collection Runner — 130/130 Tests Passed
![Postman Collection Runner Summary](../screenshots/stage-6-revenue/01-postman-runner-summary.png)

---

## 3. Kết luận Giai đoạn 6
- Hoàn thành trọn vẹn toàn bộ nhóm chức năng nghiệp vụ quản lý vườn, rau, bán hàng và thống kê doanh thu (Giai đoạn 1 → 6).
- Sẵn sàng chuyển sang nhóm chức năng **IoT & Realtime**, bắt đầu từ **Giai đoạn 7: `DevicesModule`**.
