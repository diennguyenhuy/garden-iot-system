# Development Plan & Technical Overview

> Tài liệu ghi nhận trạng thái kỹ thuật hiện tại, phạm vi triển khai và
> kế hoạch phát triển dự án.\
> Đây là tài liệu phục vụ quá trình phát triển; mô tả yêu cầu và nghiệp
> vụ tổng thể được trình bày trong Requirement Document.

## 1. Technology Stack

### 1.1. Backend --- hiện tại

  -----------------------------------------------------------------------
  Thành phần              Công nghệ / phiên bản   Vai trò
  ----------------------- ----------------------- -----------------------
  Runtime                 Node.js                 Môi trường chạy ứng
                                                  dụng

  Backend framework       NestJS 12               Xây dựng REST API và tổ
                                                  chức các module

  Programming language    TypeScript 6            Ngôn ngữ phát triển

  Database                PostgreSQL 18           Cơ sở dữ liệu quan hệ

  ORM                     Prisma 7.10.1           Khai báo schema,
                                                  migration và truy cập
                                                  dữ liệu

  PostgreSQL driver       `pg` 8.23.1             Driver kết nối
                                                  PostgreSQL

  Prisma adapter          `@prisma/adapter-pg`    Kết nối Prisma Client
                          7.10.1                  với PostgreSQL thông
                                                  qua driver adapter

  Environment variables   `.env`, `dotenv`        Cấu hình thông tin môi
                                                  trường
  -----------------------------------------------------------------------

Ứng dụng sử dụng TypeScript với cấu hình module `NodeNext` và ESM.
Prisma 7 được cấu hình thông qua Prisma config và PostgreSQL driver
adapter.

### 1.2. Công nghệ dự kiến tích hợp

Các công nghệ dưới đây thuộc phạm vi triển khai tiếp theo, chưa được xem
là đã hoàn thành chỉ vì đã có trong kế hoạch.

  -----------------------------------------------------------------------
  Thành phần              Công nghệ dự kiến       Mục đích
  ----------------------- ----------------------- -----------------------
  Authentication          Passport, JWT,          Xác thực người dùng
                          `@nestjs/jwt`           

  Authorization           NestJS Guards và custom Phân quyền theo role và
                          decorators              quyền sở hữu tài nguyên

  Validation              `class-validator`,      Kiểm tra dữ liệu đầu
                          `class-transformer`,    vào
                          NestJS `ValidationPipe` 

  API documentation       `@nestjs/swagger`       Tạo tài liệu và giao
                                                  diện thử nghiệm API

  IoT messaging           MQTT, NestJS MQTT       Trao đổi dữ liệu và
                          transport / MQTT client command với thiết bị

  Realtime communication  NestJS WebSocket        Truyền dữ liệu cảm biến
                          Gateway                 đến client

  Configuration           `@nestjs/config`        Quản lý cấu hình ứng
                                                  dụng

  Testing                 Postman;                Kiểm thử API và các
                          unit/integration        thành phần nghiệp vụ
                          testing ở giai đoạn     
                          hoàn thiện              
  -----------------------------------------------------------------------

### 1.3. Các project hỗ trợ định hướng mở rộng

Dự kiến tổ chức thành các project độc lập:

-   **Backend:** NestJS application hiện tại.
-   **IoT Simulator:** mô phỏng thiết bị ESP32, cảm biến và LED; dự kiến
    nghiên cứu Wokwi và khả năng làm việc với VS Code.
-   **Frontend:** ứng dụng React + TypeScript nhỏ để sử dụng REST API và
    WebSocket.

Hai project hỗ trợ không phải dependency bắt buộc của backend. Chúng
giao tiếp với backend thông qua các giao thức đã xác định, thay vì tích
hợp source code trực tiếp vào backend.

------------------------------------------------------------------------

## 2. Công việc đã hoàn thành

### 2.1. Khởi tạo backend

-   Khởi tạo dự án NestJS và xác nhận ứng dụng có thể build, khởi chạy ở
    chế độ development.
-   Cấu hình TypeScript theo ESM / `NodeNext`.
-   Tổ chức cấu trúc ban đầu để tích hợp các module nghiệp vụ.

### 2.2. Cài đặt và cấu hình PostgreSQL

-   Cài đặt PostgreSQL 18 trên môi trường phát triển.
-   Tạo database `garden_iot`.
-   Cấu hình biến `DATABASE_URL` trong file `.env`.
-   Sử dụng PostgreSQL native trên máy phát triển; Docker không phải yêu
    cầu của môi trường hiện tại.

### 2.3. Tích hợp Prisma

-   Cài đặt Prisma CLI, Prisma Client, PostgreSQL driver và Prisma
    driver adapter.
-   Khởi tạo Prisma schema và Prisma config.
-   Cấu hình Prisma Client sử dụng `PrismaPg` adapter.
-   Xây dựng `PrismaService` trong NestJS, quản lý kết nối qua lifecycle
    hooks `OnModuleInit` và `OnModuleDestroy`.
-   Tạo `DatabaseModule` để cung cấp `PrismaService` cho các module
    khác.
-   Xác nhận `prisma validate` và NestJS build/start hoạt động.

### 2.4. Thiết kế database và migration

Đã xây dựng schema quan hệ cho các nhóm dữ liệu chính:

-   `User`
-   `Garden`
-   `Vegetable`
-   `VegetablePrice`
-   `Sale`
-   `SaleItem`
-   `IoTDevice`
-   `SensorData`

Các quyết định thiết kế đáng chú ý:

-   Sử dụng UUID cho primary key.
-   Sử dụng `TIMESTAMPTZ(6)` cho các trường thời gian.
-   Sử dụng `DECIMAL` cho dữ liệu tiền tệ và các giá trị đo cần độ chính
    xác thập phân.
-   Lưu lịch sử giá trong `VegetablePrice`; cập nhật giá tạo bản ghi
    lịch sử mới thay vì ghi đè lịch sử cũ.
-   `SaleItem` lưu snapshot tên rau và đơn giá tại thời điểm bán.
-   `Sale.totalAmount` được lưu để thuận tiện cho truy vấn tổng hợp; giá
    trị phải được tính từ các `SaleItem` trong cùng transaction.
-   `SensorData` liên kết với `IoTDevice`; Garden được xác định thông
    qua thiết bị.
-   Một số foreign key lịch sử được thiết kế nullable với
    `ON DELETE SET NULL`, kết hợp snapshot fields để bảo toàn ý nghĩa dữ
    liệu lịch sử.
-   Bổ sung index cho các trường thường được sử dụng khi truy vấn.
-   Bổ sung SQL `CHECK` constraints cho số lượng, giá, khoảng thời gian
    hiệu lực, tổng tiền và giới hạn độ ẩm.

Migration khởi tạo đã được tạo ở chế độ `--create-only` và rà soát trước
khi áp dụng. Sau khi áp dụng migration, cần tiếp tục xác nhận trạng thái
thực tế của database và Prisma Client.

------------------------------------------------------------------------

## 3. Phạm vi module nghiệp vụ

Các module dưới đây là ranh giới chức năng dự kiến trong backend. Việc
chia module nhằm tách trách nhiệm và kiểm soát dependency; không đồng
nghĩa mỗi module phải là một microservice độc lập.

  ----------------------------------------------------------------------------
  Nhóm                    Module                       Phạm vi trách nhiệm
  ----------------------- ---------------------------- -----------------------
  Tài khoản và bảo mật    `UsersModule`                Quản lý thông tin tài
                                                       khoản và các thao tác
                                                       người dùng được phép
                                                       thực hiện

  Tài khoản và bảo mật    `AuthModule`                 Register, login,
                                                       password hashing, JWT
                                                       authentication

  Tài khoản và bảo mật    Guards / Authorization       Xác thực request,
                                                       role-based access và
                                                       kiểm tra quyền sở hữu
                                                       tài nguyên

  Quản lý vườn            `GardensModule`              CRUD Garden; áp dụng
                                                       quyền truy cập theo
                                                       User/Admin

  Quản lý rau             `VegetablesModule`           CRUD Vegetable, theo
                                                       dõi số lượng nhập/bán,
                                                       quản lý giá hiện tại và
                                                       lịch sử giá

  Bán hàng                `SalesModule`                Tạo giao dịch gồm nhiều
                                                       SaleItem, kiểm tra tồn
                                                       kho, snapshot giá và
                                                       cập nhật số lượng đã
                                                       bán

  Thống kê                `RevenueModule`              Truy vấn doanh thu theo
                                                       ngày, tuần, tháng và
                                                       theo Garden

  Thiết bị                `DevicesModule`              Quản lý IoTDevice và
                                                       liên kết thiết bị với
                                                       Garden

  IoT communication       `MqttModule`                 Nhận telemetry và
                                                       publish command qua
                                                       MQTT Broker

  Dữ liệu cảm biến        `SensorDataModule`           Lưu trữ, truy vấn dữ
                                                       liệu nhiệt độ và độ ẩm

  Realtime                `WebSocketModule`            Quản lý kết nối và
                                                       chuyển tiếp dữ liệu
                                                       realtime đến client

  Điều khiển              `EnvironmentControlModule`   Tiếp nhận yêu cầu điều
                                                       khiển LED và gửi
                                                       command qua MQTT
  ----------------------------------------------------------------------------

### 3.1. Các quy tắc nghiệp vụ cần bảo đảm

-   User chỉ được truy cập và quản lý Garden thuộc quyền sở hữu của
    mình; Admin có quyền quản lý toàn bộ Garden.
-   Vegetable phải thuộc một Garden.
-   Số lượng bán không được âm và không được vượt quá số lượng đã nhập.
-   Cập nhật giá phải bảo toàn lịch sử giá; thay đổi giá hiện tại và tạo
    bản ghi lịch sử phải được thực hiện nhất quán trong database
    transaction.
-   Một Sale thuộc một Garden và có ít nhất một SaleItem.
-   Các Vegetable trong cùng Sale phải thuộc Garden của Sale.
-   `SaleItem.unitPrice` là giá snapshot tại thời điểm bán; không lấy
    giá hiện tại để diễn giải lại giao dịch cũ.
-   Việc tạo Sale, tạo SaleItem, cập nhật số lượng đã bán và tính
    `Sale.totalAmount` phải được thực hiện trong một transaction.
-   Telemetry phải được xác định theo thiết bị gửi và được kiểm tra
    trước khi lưu.
-   Chỉ người có quyền trên Garden tương ứng mới được gửi lệnh điều
    khiển thiết bị của Garden đó.

------------------------------------------------------------------------

## 4. Thứ tự triển khai

Thứ tự dưới đây được sắp xếp theo dependency giữa các nhóm chức năng,
không chỉ theo thứ tự liệt kê module.

  ----------------------------------------------------------------------------
  Giai đoạn               Nội dung                     Kết quả mong đợi
  ----------------------- ---------------------------- -----------------------
  1                       `UsersModule` và             Đăng ký, đăng nhập, JWT
                          `AuthModule`                 và cơ chế xác thực

  2                       Authorization: Guards,       Có thể bảo vệ endpoint
                          decorators và ownership      theo role và quyền sở
                          checks                       hữu

  3                       `GardensModule`              CRUD Garden và kiểm
                                                       soát truy cập Garden

  4                       `VegetablesModule`           CRUD Vegetable, tồn kho
                                                       và lịch sử giá

  5                       `SalesModule`                Tạo giao dịch an toàn
                                                       bằng database
                                                       transaction

  6                       `RevenueModule`              Truy vấn doanh thu theo
                                                       thời gian và Garden

  7                       `DevicesModule`              Đăng ký và quản lý
                                                       thiết bị IoT

  8                       `SensorDataModule` và        Nhận, kiểm tra và lưu
                          `MqttModule`                 telemetry

  9                       `WebSocketModule`            Phát telemetry realtime
                                                       đến client

  10                      `EnvironmentControlModule`   Gửi lệnh điều khiển LED
                                                       qua MQTT

  11                      Hoàn thiện toàn hệ thống     Swagger, cấu hình,
                                                       logging, error handling
                                                       và kiểm thử bổ sung
  ----------------------------------------------------------------------------

### 4.1. Nguyên tắc triển khai

-   Hoàn thành một lát chức năng có thể chạy và kiểm thử được trước khi
    chuyển sang chức năng tiếp theo.
-   Thiết kế API contract, DTO và business rules trước khi triển khai
    controller/service.
-   Ưu tiên xử lý đúng nghiệp vụ và tính nhất quán dữ liệu trước khi tối
    ưu hoặc bổ sung abstraction.
-   Duy trì modular monolith trong NestJS ở giai đoạn hiện tại. Việc đã
    tìm hiểu NestJS Microservices không bắt buộc phải chuyển các module
    nghiệp vụ thành microservices.
-   Các module chỉ phụ thuộc vào abstraction hoặc public interface cần
    thiết; tránh truy cập trực tiếp implementation nội bộ của module
    khác khi không cần thiết.

------------------------------------------------------------------------

## 5. Quy trình kiểm thử

Quá trình phát triển backend áp dụng cách làm theo từng bước: triển
khai, chạy thử, kiểm tra kết quả và xử lý lỗi trước khi mở rộng phạm vi.

### 5.1. Chu trình kiểm thử cho mỗi module

1.  **Review thiết kế:** xác định endpoint, request/response, DTO,
    business rules và quyền truy cập.
2.  **Build và khởi chạy:** chạy build để phát hiện lỗi
    TypeScript/module; chạy ứng dụng ở chế độ development để phát hiện
    lỗi runtime.
3.  **Kiểm thử API:** sử dụng Postman gửi request và kiểm tra response,
    status code, dữ liệu trả về.
4.  **Kiểm tra persistence:** sử dụng PostgreSQL/pgAdmin hoặc Prisma
    Studio để xác minh dữ liệu đã được tạo, cập nhật hoặc xóa đúng.
5.  **Kiểm thử dữ liệu không hợp lệ:** thiếu trường, sai kiểu dữ liệu,
    giá trị ngoài phạm vi, ID không tồn tại và các trường hợp vi phạm
    constraint.
6.  **Kiểm thử authorization:** thử truy cập bằng token không hợp lệ,
    role không phù hợp hoặc tài nguyên thuộc User khác.
7.  **Kiểm thử nghiệp vụ và transaction:** kiểm tra các điều kiện biên,
    lỗi giữa transaction và xác nhận dữ liệu không bị cập nhật dở dang.
8.  **Review và refactor:** xem lại cấu trúc module, dependency, xử lý
    lỗi và cập nhật tài liệu.

### 5.2. Công cụ kiểm thử

  -----------------------------------------------------------------------
  Công cụ                             Mục đích
  ----------------------------------- -----------------------------------
  Postman                             Kiểm thử REST API và WebSocket

  PostgreSQL / pgAdmin                Xác minh dữ liệu và quan hệ trong
                                      database

  Prisma Studio                       Quan sát dữ liệu thông qua Prisma

  MQTTX                               Publish/subscribe để mô phỏng MQTT
                                      client và kiểm tra message

  Wokwi (dự kiến)                     Mô phỏng thiết bị ESP32 và các
                                      thành phần IoT

  Unit / integration tests (giai đoạn Kiểm tra logic độc lập và tương tác
  bổ sung)                            giữa các thành phần
  -----------------------------------------------------------------------

### 5.3. Các nhóm test case cần có

-   **CRUD:** tạo, đọc, cập nhật, xóa; kiểm tra resource không tồn tại.
-   **Validation:** thiếu field, sai kiểu, sai định dạng, giá trị âm
    hoặc ngoài giới hạn.
-   **Database:** unique conflict, foreign key violation và các `CHECK`
    constraints.
-   **Authentication:** đăng ký, đăng nhập, mật khẩu sai, token
    thiếu/hết hạn/không hợp lệ.
-   **Authorization:** Admin và User; User truy cập Garden của chính
    mình và Garden của người khác.
-   **Business rules:** bán vượt tồn kho, Sale không có item, Vegetable
    không thuộc Garden của Sale, cập nhật giá và lịch sử giá.
-   **Transaction:** khi một bước trong quy trình bán hàng thất bại, các
    thay đổi liên quan phải rollback.
-   **MQTT:** topic không đúng, payload sai định dạng, thiết bị không
    được đăng ký và command được publish.
-   **WebSocket:** kết nối/ngắt kết nối, nhận telemetry và chỉ nhận dữ
    liệu thuộc phạm vi được phép.

Với từng module, kết quả kiểm thử nên được ghi lại bằng
request/response, ảnh chụp hoặc log cần thiết, cùng kết luận ngắn gọn về
kết quả.

------------------------------------------------------------------------

## 6. Định hướng mở rộng

Các hạng mục trong phần này là kế hoạch mở rộng, không phải tiêu chí để
đánh giá các chức năng backend đã hoàn thành.

### 6.1. IoT Simulator

Tạo project độc lập để mô phỏng thiết bị IoT, dự kiến sử dụng ESP32 trên
Wokwi và nghiên cứu quy trình làm việc với VS Code.

Phạm vi dự kiến:

-   Tạo dữ liệu nhiệt độ và độ ẩm định kỳ.
-   Publish telemetry lên MQTT Broker.
-   Subscribe command từ backend.
-   Mô phỏng trạng thái ba LED đỏ, vàng và xanh.
-   Kiểm tra luồng hai chiều giữa backend và thiết bị mô phỏng.

Ở giai đoạn đầu có thể dùng MQTTX để giả lập MQTT client; simulator giúp
tiến thêm một bước gần với luồng hoạt động của thiết bị thực tế.

### 6.2. React Frontend

Tạo project độc lập sử dụng React và TypeScript.

Các màn hình dự kiến:

-   Login/Register.
-   Garden dashboard và Garden management.
-   Vegetable management.
-   Sales và Revenue dashboard.
-   Sensor monitoring với dữ liệu realtime.
-   LED control panel.

Frontend sử dụng REST API cho các thao tác CRUD/truy vấn và WebSocket để
nhận dữ liệu cảm biến realtime. Project frontend chỉ bắt đầu sau khi các
API backend tương ứng đã ổn định ở mức cần thiết.

### 6.3. Các nghiệp vụ và kỹ thuật mở rộng theo định hướng tài liệu thực tập

  -----------------------------------------------------------------------
  Hạng mục                            Nội dung định hướng
  ----------------------------------- -----------------------------------
  Swagger                             Mô tả endpoint, DTO, response và cơ
                                      chế Bearer authentication

  Environment configuration           Chuẩn hóa `.env`, sử dụng
                                      `ConfigModule` và kiểm tra cấu hình
                                      cần thiết khi khởi động

  Logging                             Bổ sung logging có cấu trúc cho
                                      request và các sự kiện nghiệp vụ
                                      quan trọng

  Error handling                      Chuẩn hóa exception và error
                                      response

  Unit testing                        Kiểm thử các service và business
                                      rules độc lập

  Integration testing                 Kiểm thử tương tác giữa module,
                                      Prisma và database

  Revenue charts                      Cung cấp dữ liệu thống kê để
                                      frontend hiển thị biểu đồ doanh thu

  Environmental notifications         Cảnh báo khi nhiệt độ hoặc độ ẩm
                                      vượt ngưỡng cấu hình

  Redis caching                       Cân nhắc cache dữ liệu doanh thu
                                      hoặc dữ liệu cảm biến gần nhất khi
                                      có nhu cầu tối ưu

  Microservices exploration           Tiếp tục tìm hiểu cách tách service
                                      khi có yêu cầu triển khai độc lập
                                      thực sự; không mặc định áp dụng cho
                                      toàn bộ backend
  -----------------------------------------------------------------------

### 6.4. Nguyên tắc ưu tiên

1.  Hoàn thành và kiểm thử các nghiệp vụ bắt buộc trong backend.
2.  Hoàn thiện luồng MQTT, lưu dữ liệu cảm biến và WebSocket.
3.  Xây dựng IoT Simulator để kiểm tra tích hợp gần với thiết bị thực
    tế.
4.  Xây dựng React Frontend để minh họa trải nghiệm sử dụng end-to-end.
5.  Bổ sung logging, testing, notifications, charts và caching theo thời
    gian và nhu cầu thực tế.

------------------------------------------------------------------------

## 7. Trạng thái tài liệu

Tài liệu này được cập nhật khi có thay đổi đáng kể về technology stack,
schema, phạm vi module hoặc thứ tự triển khai. Trạng thái hoàn thành của
từng chức năng cần được xác nhận bằng implementation và kết quả kiểm thử
thực tế; việc một hạng mục xuất hiện trong roadmap không có nghĩa hạng
mục đó đã được triển khai.
