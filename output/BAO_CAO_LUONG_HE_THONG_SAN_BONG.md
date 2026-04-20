# BÁO CÁO LUỒNG HỆ THỐNG ĐẶT SÂN BÓNG VÀ GIẢI THÍCH CODE

## 1. Giới thiệu đề tài

Đề tài xây dựng một hệ thống đặt sân bóng phủi theo mô hình web application, gồm:

- Frontend cho người dùng đặt sân, theo dõi booking, cập nhật tài khoản
- Frontend admin để quản lý sân, lịch bảo trì, người dùng và xử lý booking
- Backend API dùng ExpressJS để xử lý nghiệp vụ
- Cơ sở dữ liệu MySQL thông qua Drizzle ORM
- Bổ sung cơ chế chấm điểm rủi ro bỏ cọc để hỗ trợ admin giảm thiểu thất thoát

Mục tiêu của hệ thống là:

- Cho phép người dùng xem lịch sân trống
- Đặt sân theo khung giờ hợp lệ
- Không cho đặt trùng lịch
- Hỗ trợ admin khóa sân để bảo trì
- Theo dõi trạng thái đặt cọc, hoàn tất, hủy, bỏ cọc
- Cảnh báo các booking có nguy cơ bỏ cọc cao

## 2. Công nghệ sử dụng

### 2.1. Frontend

- Next.js App Router
- React
- TypeScript
- CSS tự viết trong `frontend/src/app/globals.css`
- Ant Design dùng ở một số thành phần giao diện

### 2.2. Backend

- Node.js
- Express 5
- JWT cho xác thực
- bcryptjs để băm mật khẩu
- multer để upload ảnh

### 2.3. Cơ sở dữ liệu

- MySQL
- Drizzle ORM
- drizzle-kit để đồng bộ schema

## 3. Kiến trúc tổng thể

Hệ thống được chia thành 3 lớp chính:

1. Lớp giao diện frontend
2. Lớp xử lý nghiệp vụ backend
3. Lớp lưu trữ dữ liệu MySQL

```mermaid
flowchart LR
    U["Người dùng / Admin"] --> FE["Frontend Next.js"]
    FE --> API["Backend Express API"]
    API --> DB["MySQL + Drizzle ORM"]
```

### 3.1. Luồng khởi động backend

- File `backend/src/index.js` là điểm vào của server
- Hàm `createApp()` trong `backend/src/app.js` khởi tạo Express app
- Toàn bộ API được mount tại prefix `/api`
- Middleware lỗi và route không tồn tại được xử lý tập trung ở cuối

### 3.2. Luồng khởi động frontend

- Frontend sử dụng App Router của Next.js
- Trang chủ nằm ở `frontend/src/app/page.tsx`
- Các trang con được tách theo thư mục như `fields`, `my-bookings`, `admin`, `account`, `login`, `register`

## 4. Cấu trúc thư mục quan trọng

### 4.1. Backend

```text
backend/src
|-- app.js
|-- index.js
|-- db
|   |-- index.js
|   |-- schema.js
|   `-- seed-sample-data.js
|-- modules
|   |-- auth
|   |-- bookings
|   |-- fields
|   |-- maintenances
|   |-- schedules
|   |-- users
|   `-- uploads
|-- core
|   |-- auth
|   |-- errors
|   |-- http
|   `-- middleware
`-- test
```

### 4.2. Frontend

```text
frontend/src
|-- app
|   |-- page.tsx
|   |-- fields/page.tsx
|   |-- my-bookings/page.tsx
|   |-- admin/page.tsx
|   |-- account/page.tsx
|   |-- login/page.tsx
|   `-- register/page.tsx
|-- components
|   `-- site-shell.tsx
`-- lib
    |-- api-client.ts
    `-- client-auth.ts
```

## 5. Thiết kế cơ sở dữ liệu

Hệ thống hiện tại sử dụng 3 bảng chính:

- `users`
- `fields`
- `schedules`

Trong đó `schedules` là bảng trung tâm, dùng chung cho:

- booking
- maintenance

### 5.1. Sơ đồ ER

```mermaid
erDiagram
    USERS ||--o{ SCHEDULES : "tạo booking"
    USERS ||--o{ SCHEDULES : "admin xử lý / tạo bảo trì"
    FIELDS ||--o{ SCHEDULES : "sở hữu lịch"

    USERS {
        int id PK
        string full_name
        string email
        string password_hash
        string role_name
        string provider
    }

    FIELDS {
        int id PK
        string name
        string description
        string address
        number price_per_hour
        string open_time
        string close_time
        int slot_minutes
        string field_type
    }

    SCHEDULES {
        int id PK
        int field_id FK
        string schedule_type
        string schedule_date
        string start_time
        string end_time
        int user_id FK
        number base_price
        number deposit_amount
        string status
        timestamp resolved_at
        int resolved_by_admin_id
        number risk_score
        string risk_level
        text risk_reasons
        timestamp risk_scored_at
        string maintenance_mode
        text maintenance_note
        int created_by_admin_id
    }
```

### 5.2. Giải thích từng bảng

#### Bảng `users`

Bảng này lưu tài khoản của hệ thống.

- `role_name` chỉ còn 2 vai trò: `user` và `admin`
- `provider` cho biết cách đăng nhập: `password`, `google`, `mock`

#### Bảng `fields`

Bảng này lưu thông tin sân bóng:

- tên sân
- địa chỉ
- giá theo giờ
- giờ mở cửa và đóng cửa
- độ dài mỗi slot

#### Bảng `schedules`

Bảng này lưu tất cả lịch nghiệp vụ.

Nếu `schedule_type = booking`:

- record là một lịch đặt sân
- dùng các cột `user_id`, `base_price`, `deposit_amount`, `status`, `risk_score`, `risk_level`

Nếu `schedule_type = maintenance`:

- record là một lịch bảo trì
- dùng `maintenance_mode`, `maintenance_note`, `created_by_admin_id`

## 6. Kiến trúc code backend theo module

Mỗi nghiệp vụ được chia thành các lớp:

- `routes`: khai báo endpoint
- `controller`: nhận request, gọi service, trả response
- `service`: xử lý nghiệp vụ
- `repository`: thao tác dữ liệu với DB

```mermaid
flowchart LR
    R["Route"] --> C["Controller"]
    C --> S["Service"]
    S --> Repo["Repository"]
    Repo --> DB["MySQL"]
```

### 6.1. Module Auth

Vai trò:

- đăng ký
- đăng nhập
- lấy thông tin `me`
- đổi mật khẩu
- quên mật khẩu
- OAuth Google
- mock login phục vụ local development

Luồng xử lý:

1. Controller nhận dữ liệu từ request
2. Service validate email, password, tên
3. Repository đọc và ghi bảng `users`
4. Service ký JWT và trả access token

### 6.2. Module Fields

Vai trò:

- liệt kê sân
- tạo sân
- sửa sân
- xóa sân
- sinh các slot trống theo ngày

Phần `field-slots.service.js` là nơi tính ra danh sách slot theo ngày dựa trên:

- giờ mở cửa
- giờ đóng cửa
- `slot_minutes`
- booking đã tồn tại
- lịch maintenance

### 6.3. Module Bookings

Đây là module quan trọng nhất.

Chức năng:

- tạo booking
- xem booking của tôi
- admin xem toàn bộ booking
- xác nhận đã cọc
- hủy booking
- admin cập nhật trạng thái `completed`, `cancelled`, `forfeited`

### 6.4. Module Maintenances

Chức năng:

- admin tạo lịch bảo trì
- admin cập nhật lịch bảo trì
- admin xóa lịch bảo trì
- chống trùng giữa maintenance và booking đang active

### 6.5. Module Schedules

Module này đóng vai trò kho dữ liệu chung.

- Booking và maintenance đều được lưu trong `schedules`
- Nhiều repository nghiệp vụ khác nhau sẽ map record trong `schedules` thành hình dạng dữ liệu phù hợp

## 7. Luồng nghiệp vụ chi tiết

### 7.1. Luồng đăng ký và đăng nhập

```mermaid
sequenceDiagram
    participant U as User
    participant FE as Frontend
    participant API as Auth API
    participant DB as MySQL

    U->>FE: Nhập thông tin đăng ký
    FE->>API: POST /api/auth/register
    API->>DB: Insert user
    API-->>FE: accessToken + thông tin user
    FE-->>U: Đăng nhập thành công
```

Sau khi đăng nhập:

- Frontend lưu `accessToken`
- Mỗi request tiếp theo sẽ gắn token trong header `Authorization`
- Backend giải mã token bằng middleware `authGuard`

### 7.2. Luồng xem slot sân

Khi người dùng mở trang sân và chọn ngày:

1. Frontend gọi `GET /api/fields/:fieldId/slots?date=...`
2. Backend đọc cấu hình sân từ bảng `fields`
3. Backend lấy booking của sân trong ngày đó
4. Backend lấy maintenance của sân trong ngày đó
5. Backend sinh từng slot và gắn một trong 3 trạng thái:
   - `available`
   - `booked`
   - `maintenance`

### 7.3. Luồng tạo booking

```mermaid
sequenceDiagram
    participant U as User
    participant FE as Frontend
    participant API as Booking Service
    participant DB as MySQL

    U->>FE: Chọn sân, ngày, giờ
    FE->>API: POST /api/bookings
    API->>DB: Đọc field
    API->>DB: Kiểm tra maintenance
    API->>DB: Kiểm tra booking trùng lịch
    API->>API: Tính basePrice, depositAmount
    API->>DB: Insert booking vào schedules
    API->>API: Tính risk score
    API->>DB: Update risk_score, risk_level, risk_reasons
    API-->>FE: Trả booking đã tạo
```

### Điều kiện hợp lệ khi tạo booking

- Ngày phải đúng format
- Giờ bắt đầu phải nằm trong khung hoạt động của sân
- Giờ phải khớp bước nhảy theo `slot_minutes`
- Không được trùng maintenance
- Không được trùng booking active của sân
- Không được trùng lịch với booking active khác của chính user

### Công thức tính giá

- `basePrice = pricePerHour * slotMinutes / 60`
- `depositAmount = 30% * basePrice`

### 7.4. Luồng hủy booking

Người dùng có thể hủy booking nếu booking đang ở:

- `pending_deposit`
- `deposited`

Không thể hủy nếu:

- booking đã hoàn tất
- booking đã bỏ cọc
- booking đã kết thúc rồi

### 7.5. Luồng tạo maintenance

Admin tạo maintenance thông qua `POST /api/admin/maintenances`.

Hệ thống:

1. Validate `fieldId`, `date`, `mode`
2. Kiểm tra sân có tồn tại không
3. Đọc các booking của sân trong ngày
4. Nếu trùng lịch active thì từ chối tạo maintenance
5. Nếu hợp lệ thì ghi maintenance vào `schedules`

## 8. Chấm điểm rủi ro bỏ cọc

Đây là phần AI/ML version 1 theo hướng heuristic và thống kê hành vi.

Mục đích:

- Không thay thế admin
- Chỉ đóng vai trò cảnh báo sớm
- Tạo nền dữ liệu để sau này có thể train model học máy thật

### 8.1. Định nghĩa bỏ cọc

Hệ thống hiện tại định nghĩa:

- Booking đã `deposited`
- Đã qua `endTime + 60 phút`
- Admin vẫn chưa đánh dấu `completed`

Lúc này booking được xem là cần chú ý.
Admin có thể:

- đánh dấu `completed`
- hoặc đánh dấu `forfeited`

### 8.2. Công thức risk score

Điểm rủi ro được tính trong khoảng `0.02 -> 0.98`.

Điểm nền:

- `0.18`

Cộng thêm:

- `+0.22` nếu user chưa có booking `completed`
- `+0.20` cho mỗi booking `forfeited` trước đó, tối đa 2 lần
- `+0.10` cho mỗi booking `cancelled` trước đó, tối đa 3 lần
- `+0.18` nếu đặt sân trước giờ đá dưới 6 tiếng
- `+0.08` nếu đặt sân trong khoảng 6 đến dưới 24 tiếng
- `+0.12` nếu user còn booking active khác trong cùng ngày

Cộng trừ:

- `-0.05` cho mỗi booking `completed` trước đó, tối đa 4 lần

### 8.3. Phân mức rủi ro

- `low`: nhỏ hơn `0.40`
- `medium`: từ `0.40` đến `0.69`
- `high`: từ `0.70` trở lên

### 8.4. Lý do giải thích risk

Hệ thống lưu tối đa 3 lý do nổi bật nhất, ví dụ:

- Có lịch sử bỏ cọc
- Tài khoản chưa có lịch sử hoàn tất
- Đặt sân sát giờ
- Có booking khác cùng ngày
- Từng hủy booking

## 9. Luồng cảnh báo admin

```mermaid
sequenceDiagram
    participant Admin
    participant UI as Admin Page
    participant API as Admin Booking API
    participant Risk as Risk Service
    participant DB as MySQL

    Admin->>UI: Mở trang admin
    UI->>API: GET /api/admin/bookings
    API->>DB: Đọc danh sách booking
    API->>Risk: Tính hoặc làm mới risk score
    Risk->>DB: Cập nhật risk nếu cần
    API-->>UI: Trả bookings + riskScore + needsAttention
    UI-->>Admin: Tô nổi row, hiện badge Cần xử lý
```

### 9.1. Dữ liệu admin nhận được

Admin page nhận thêm:

- `riskScore`
- `riskLevel`
- `riskReasons`
- `needsAttention`
- `attentionType`

### 9.2. Cách hiển thị trên giao diện

- Badge tổng `Cần xử lý`
- Dòng booking được tô màu nếu:
  - `needsAttention = true`
  - hoặc `riskLevel = high`
- Nút nhanh:
  - `Hoàn thành`
  - `Bỏ cọc`
  - `Hủy`

## 10. Giải thích frontend theo trang

### 10.1. Trang chủ

`frontend/src/app/page.tsx`

Vai trò:

- Giới thiệu hệ thống
- Điều hướng người dùng đến trang đặt sân

### 10.2. Trang đặt sân

`frontend/src/app/fields/page.tsx`

Vai trò:

- Hiện danh sách sân
- Chọn ngày
- Xem slot trống
- Tạo booking

### 10.3. Trang booking của tôi

`frontend/src/app/my-bookings/page.tsx`

Vai trò:

- Xem danh sách booking của user
- Lọc theo trạng thái
- Hủy booking nếu còn hợp lệ

### 10.4. Trang admin

`frontend/src/app/admin/page.tsx`

Vai trò:

- Quản lý sân
- Quản lý maintenance
- Quản lý user
- Theo dõi booking và rủi ro bỏ cọc

## 11. Các API chính

### 11.1. Auth

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `PUT /api/auth/profile`
- `POST /api/auth/change-password`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`

### 11.2. Fields

- `GET /api/fields`
- `GET /api/fields/:fieldId/slots`
- `POST /api/fields`
- `PUT /api/fields/:fieldId`
- `DELETE /api/fields/:fieldId`

### 11.3. Bookings

- `POST /api/bookings`
- `GET /api/bookings/me`
- `POST /api/bookings/:bookingId/confirm-deposit`
- `POST /api/bookings/:bookingId/cancel`

### 11.4. Admin bookings

- `GET /api/admin/bookings`
- `PUT /api/admin/bookings/:bookingId/status`

### 11.5. Maintenances

- `GET /api/admin/maintenances`
- `POST /api/admin/maintenances`
- `PUT /api/admin/maintenances/:maintenanceId`
- `DELETE /api/admin/maintenances/:maintenanceId`

## 12. Test và kiểm thử

Hệ thống có test backend bằng Vitest và Supertest.

Nội dung kiểm thử:

- đăng ký và đăng nhập
- CRUD sân
- tạo booking
- chặn đặt trùng lịch
- xác nhận cọc và hủy booking
- chặn booking trùng maintenance
- phát hiện booking quá hạn cần xử lý
- cập nhật `forfeited` và tăng risk cho lần đặt sau

Ngoài ra:

- Frontend được build production bằng `next build`
- Backend đã test xanh sau khi push schema mới

## 13. Điểm nổi bật của đề tài

### 13.1. Điểm mạnh kỹ thuật

- Kiến trúc rõ ràng theo module
- Dùng 1 bảng `schedules` để gom 2 nghiệp vụ `booking` và `maintenance`
- Có xác thực JWT
- Có role `user/admin`
- Có risk scoring và alert admin

### 13.2. Điểm mạnh nghiệp vụ

- Giảm đặt trùng lịch
- Quản lý maintenance đồng bộ với booking
- Hỗ trợ admin xử lý bỏ cọc chủ động
- Tạo nền dữ liệu cho phase học máy trong tương lai

## 14. Hướng phát triển tiếp theo

Nếu mở rộng thành đồ án lớn hơn, có thể phát triển:

- Thêm bảng payments để theo dõi giao dịch thật
- Gửi email, Zalo hoặc Telegram alert cho admin
- Lưu lịch sử thao tác admin
- Train logistic regression hoặc XGBoost trên dữ liệu thực
- Xây dashboard thống kê doanh thu, tần suất hủy, tần suất bỏ cọc
- Tách service chấm điểm thành microservice riêng

## 15. Kết luận

Hệ thống đặt sân bóng hiện tại đã đạt được các mục tiêu chính của một bài toán quản lý đặt sân thực tế:

- Có đầy đủ luồng đăng ký, đăng nhập, đặt sân, hủy sân, bảo trì
- Kiểm soát trùng lịch ở cả user và admin
- Dữ liệu đã được đưa về MySQL thay vì bộ nhớ tạm
- Admin có thể phát hiện sớm các booking có nguy cơ bỏ cọc

Về mặt đồ án, đây là một bài làm có tính thực dụng cao vì:

- Giải được bài toán nghiệp vụ rõ ràng
- Có mô hình dữ liệu hợp lý
- Có luồng xử lý code rõ ràng từ frontend đến backend và DB
- Có khả năng nâng cấp thành hệ thống thông minh hơn trong giai đoạn tiếp theo

---

## 16. Gợi ý cách trình bày khi bảo vệ

Nếu dùng tài liệu này để thuyết minh hoặc bảo vệ, có thể đi theo thứ tự:

1. Nêu bài toán: đặt sân, trùng lịch, quản lý cọc, nguy cơ bỏ cọc
2. Trình bày kiến trúc tổng thể
3. Trình bày thiết kế DB
4. Demo luồng đặt sân
5. Demo luồng admin quản lý maintenance
6. Demo luồng cảnh báo booking nguy cơ bỏ cọc
7. Nêu định hướng mở rộng với AI/ML thật trong tương lai

Tài liệu này phù hợp để:

- copy sang Word
- chuyển thành báo cáo đồ án
- tách thành slide thuyết trình
- dùng làm tài liệu bàn giao dự án
