# Giai đoạn 1 & 2: Config, Validation, Users, Authentication & Authorization

> Tài liệu ghi nhận kết quả triển khai và kiểm thử phục vụ báo cáo cuối kỳ.

## 1. Phạm vi đã triển khai
- **Bước 1A — Config & Validation:**
  - Tích hợp `@nestjs/config` (`ConfigModule.forRoot({ isGlobal: true })`) kèm validate `.env` bằng **Zod** (`src/common/config/env.validation.ts`).
  - Kích hoạt `StandardSchemaValidationPipe` toàn cục trong `src/main.ts`.
  - Cập nhật `PrismaService` đọc `DATABASE_URL` thông qua `ConfigService`.
- **Bước 1B — `UsersModule`:**
  - Tạo `SafeUser` và `SAFE_USER_SELECT` đảm bảo không bao giờ trả trường `password` ra response.
  - Xử lý chuẩn hóa email (`trim().toLowerCase()`) và bắt lỗi unique constraint `P2002` của Prisma → `409 Conflict`.
- **Bước 1C — `AuthModule` (Passport + JWT + bcrypt + Zod):**
  - `POST /auth/register`: validate đầu vào bằng Zod, hash mật khẩu bằng `bcrypt`, trả về `{ user, accessToken }`.
  - `POST /auth/login`: xác thực email & mật khẩu, trả về `{ user, accessToken }`.
  - Cấu hình `JwtModule.registerAsync()` và `JwtStrategy`.
- **Bước 1D — Authorization (Global Guards & Decorators):**
  - Đăng ký `JwtAuthGuard` và `RolesGuard` làm Global Guards (`APP_GUARD`) theo đúng thứ tự trong `AppModule`.
  - Xây dựng các custom decorators: `@Public()`, `@Roles()`, `@CurrentUser()`.
  - Xây dựng `UsersController` với `GET /users/me` (authenticated) và `GET /users` (`@Roles(UserRole.ADMIN)`).

---

## 2. Kết quả kiểm thử Bước 1C (Authentication)

| STT | Test case | Endpoint | Kết quả thực tế | Đánh giá |
| :-: | :--- | :--- | :--- | :--- |
| 1 | Đăng ký hợp lệ | `POST /auth/register` | `201 Created`, trả `SafeUser` + `accessToken` | Đạt |
| 2 | Kiểm tra DB (Prisma Studio) | Bảng `users` | Lưu bản ghi mới, cột `password` đã được hash `$2b$10$...`, role `USER` | Đạt |
| 3 | Đăng ký trùng email (khác hoa/thường `USER1@example.com`) | `POST /auth/register` | `409 Conflict` (`Email is already registered`) | Đạt |
| 4 | Đăng ký email sai định dạng | `POST /auth/register` | `400 Bad Request` (`email: Invalid email address`) | Đạt |
| 5 | Đăng nhập hợp lệ | `POST /auth/login` | Trả `SafeUser` + `accessToken` *(Ghi chú: đang trả `201`, nên thêm `@HttpCode(HttpStatus.OK)` để trả `200`)* | Cần tinh chỉnh nhỏ |
| 6 | Đăng nhập sai mật khẩu | `POST /auth/login` | `401 Unauthorized` (`Invalid email or password`) | Đạt |
| 7 | Đăng nhập email không tồn tại | `POST /auth/login` | `404 Not Found` *(Ghi chú bảo mật: nên cân nhắc trả chung `401` để tránh lộ email đã đăng ký — Account Enumeration)* | Ghi nhận |

### Minh chứng kiểm thử (Screenshots)

#### Hình 1. Đăng ký tài khoản thành công (`201 Created`)
![Register success](../screenshots/stage-1-auth/01-register-success.jpg)

#### Hình 2. Dữ liệu user mới trong Prisma Studio (mật khẩu đã được hash bằng bcrypt)
![Prisma Studio user row](../screenshots/stage-1-auth/02-prisma-studio-user.png)

#### Hình 3. Đăng ký trùng email (`409 Conflict`)
![Register duplicate email](../screenshots/stage-1-auth/03-register-duplicate-email.png)

#### Hình 4. Đăng ký sai định dạng email (`400 Bad Request` từ Zod)
![Register invalid email](../screenshots/stage-1-auth/04-register-invalid-email.jpg)

#### Hình 5. Đăng nhập thành công
![Login success](../screenshots/stage-1-auth/05-login-success.jpg)

#### Hình 6. Đăng nhập thất bại do sai mật khẩu (`401 Unauthorized`)
![Login wrong password](../screenshots/stage-1-auth/06-login-wrong-password.png)

#### Hình 7. Đăng nhập thất bại do email không tồn tại (`404 Not Found`)
![Login email not found](../screenshots/stage-1-auth/07-login-email-not-found.jpg)

---

## 3. Kết quả kiểm thử Bước 1D (Authorization & Guards)

| STT | Test case | Endpoint | Kết quả thực tế | Đánh giá |
| :-: | :--- | :--- | :--- | :--- |
| 8 | Gọi route được bảo vệ không có header `Authorization` | `GET /users/me` | `401 Unauthorized` | Đạt |
| 9 | Gọi `GET /users/me` với Bearer token hợp lệ | `GET /users/me` | `200 OK`, trả `SafeUser` (không có `password`) | Đạt |
| 10 | User thường (`USER`) gọi route chỉ dành cho `ADMIN` | `GET /users` | `403 Forbidden` (`Insufficient permissions`) | Đạt |
| 11 | Đổi role trên Prisma Studio thành `ADMIN` và gọi lại bằng token cũ | `GET /users` | `200 OK`, trả danh sách users (chứng minh `JwtStrategy` luôn đối chiếu lại DB) | Đạt |

### Minh chứng kiểm thử (Screenshots)

#### Hình 8. Truy cập `GET /users/me` không có header `Authorization` (`401 Unauthorized`)
![Users me unauthorized](../screenshots/stage-1-auth/08-users-me-unauthorized.png)

#### Hình 9. Truy cập `GET /users/me` thành công (`200 OK`)
![Users me success](../screenshots/stage-1-auth/09-users-me-success.png)

#### Hình 10. User thường gọi `GET /users` bị chặn (`403 Forbidden`)
![Users list forbidden](../screenshots/stage-1-auth/10-users-list-forbidden.png)

#### Hình 11. Sau khi cập nhật role thành `ADMIN` trên Prisma Studio, gọi `GET /users` thành công (`200 OK`)
![Users list admin success](../screenshots/stage-1-auth/11-users-list-admin-success.png)

---

## 4. Kết luận Giai đoạn 1 & 2
- Hệ thống đã hoàn thiện nền tảng cấu hình môi trường (`@nestjs/config` + Zod), validation toàn cục (`StandardSchemaValidationPipe`), đăng ký/đăng nhập bằng JWT + Passport + bcrypt, và cơ chế phân quyền Global Guard (`JwtAuthGuard` + `RolesGuard` + `@Public()` + `@Roles()` + `@CurrentUser()`).
- Sẵn sàng chuyển sang **Giai đoạn 3: `GardensModule`**.
