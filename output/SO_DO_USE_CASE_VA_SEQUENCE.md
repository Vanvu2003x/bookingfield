# SƠ ĐỒ USE CASE VÀ SEQUENCE DIAGRAM

## 1. Sơ đồ Use Case tổng quát

```mermaid
flowchart LR
    User["Người dùng"]
    Admin["Quản trị viên"]

    UC1["Đăng ký"]
    UC2["Đăng nhập"]
    UC3["Đăng nhập Google"]
    UC4["Xem danh sách sân"]
    UC5["Xem khung giờ trống"]
    UC6["Tạo booking"]
    UC7["Xác nhận cọc"]
    UC8["Hủy booking"]
    UC9["Xem booking của tôi"]
    UC10["Cập nhật hồ sơ"]
    UC11["Đổi mật khẩu"]
    UC12["Quên / đặt lại mật khẩu"]

    UC13["Quản lý sân"]
    UC14["Upload ảnh sân"]
    UC15["Quản lý booking"]
    UC16["Xử lý bỏ cọc"]
    UC17["Quản lý bảo trì"]
    UC18["Quản lý người dùng"]
    UC19["Xem cảnh báo rủi ro"]

    User --> UC1
    User --> UC2
    User --> UC3
    User --> UC4
    User --> UC5
    User --> UC6
    User --> UC7
    User --> UC8
    User --> UC9
    User --> UC10
    User --> UC11
    User --> UC12

    Admin --> UC2
    Admin --> UC3
    Admin --> UC4
    Admin --> UC5
    Admin --> UC13
    Admin --> UC14
    Admin --> UC15
    Admin --> UC16
    Admin --> UC17
    Admin --> UC18
    Admin --> UC19
```

## 2. Sơ đồ Use Case cho người dùng

```mermaid
flowchart TD
    User["Người dùng"]

    A["Đăng ký tài khoản"]
    B["Đăng nhập"]
    C["Xem sân"]
    D["Lọc sân"]
    E["Xem slot trống"]
    F["Đặt sân"]
    G["Xác nhận cọc"]
    H["Hủy booking"]
    I["Xem booking của tôi"]
    J["Cập nhật tên hiển thị"]
    K["Đổi mật khẩu"]
    L["Quên mật khẩu"]
    M["Đặt lại mật khẩu"]

    User --> A
    User --> B
    User --> C
    User --> D
    User --> E
    User --> F
    User --> G
    User --> H
    User --> I
    User --> J
    User --> K
    User --> L
    User --> M
```

## 3. Sơ đồ Use Case cho quản trị viên

```mermaid
flowchart TD
    Admin["Quản trị viên"]

    A["Đăng nhập"]
    B["Xem danh sách sân"]
    C["Tạo sân"]
    D["Cập nhật sân"]
    E["Xóa sân"]
    F["Upload ảnh sân"]
    G["Xem toàn bộ booking"]
    H["Lọc booking"]
    I["Đánh dấu hoàn tất"]
    J["Đánh dấu bỏ cọc"]
    K["Hủy booking"]
    L["Xem cảnh báo rủi ro"]
    M["Tạo bảo trì"]
    N["Cập nhật bảo trì"]
    O["Xóa bảo trì"]
    P["Xem danh sách user"]
    Q["Đổi role user"]
    R["Xóa user"]

    Admin --> A
    Admin --> B
    Admin --> C
    Admin --> D
    Admin --> E
    Admin --> F
    Admin --> G
    Admin --> H
    Admin --> I
    Admin --> J
    Admin --> K
    Admin --> L
    Admin --> M
    Admin --> N
    Admin --> O
    Admin --> P
    Admin --> Q
    Admin --> R
```

## 4. Sequence Diagram luồng đăng nhập

```mermaid
sequenceDiagram
    participant U as Người dùng
    participant FE as Frontend Login Page
    participant API as Auth API
    participant S as Auth Service
    participant DB as MySQL Users
    participant LS as localStorage

    U->>FE: Nhập email và mật khẩu
    FE->>API: POST /api/auth/login
    API->>S: login(email, password)
    S->>DB: Tìm user theo email
    DB-->>S: Trả user
    S->>S: So sánh bcrypt
    S->>S: Ký JWT access token
    S-->>API: accessToken + user
    API-->>FE: JSON success
    FE->>LS: Lưu access token
    FE-->>U: Thông báo thành công
    FE->>FE: Redirect /fields
```

## 5. Sequence Diagram luồng xem sân và xem slot

```mermaid
sequenceDiagram
    participant U as Người dùng
    participant FE as Trang Fields
    participant API as Fields API
    participant FS as Fields Service
    participant Slot as Field Slots Service
    participant DB as MySQL

    U->>FE: Mở trang /fields
    FE->>API: GET /api/fields
    API->>FS: listFields()
    FS->>DB: Đọc bảng fields
    DB-->>FS: Danh sách sân
    FS-->>API: Public field objects
    API-->>FE: Trả danh sách sân

    U->>FE: Chọn sân và ngày
    FE->>API: GET /api/fields/:fieldId/slots?date=...
    API->>Slot: listSlots(fieldId, date)
    Slot->>DB: Đọc field
    Slot->>DB: Đọc booking trong ngày
    Slot->>DB: Đọc maintenance trong ngày
    Slot->>Slot: Tính slot available/booked/maintenance
    Slot-->>API: fieldId + bookingDate + slots
    API-->>FE: Trả danh sách slot
    FE-->>U: Hiển thị khung giờ trống
```

## 6. Sequence Diagram luồng tạo booking

```mermaid
sequenceDiagram
    participant U as Người dùng
    participant FE as Booking Modal
    participant API as Bookings API
    participant S as Bookings Service
    participant Field as Fields Service
    participant BRepo as Bookings Repository
    participant MRepo as Maintenances Repository
    participant Risk as Risk Service
    participant DB as MySQL

    U->>FE: Chọn slot trống
    FE->>API: POST /api/bookings
    API->>S: createBooking(...)
    S->>Field: getFieldOrThrow(fieldId)
    Field->>DB: Đọc field
    S->>S: Tính startMinutes/endMinutes
    S->>MRepo: listByFieldDate(fieldId, date)
    MRepo->>DB: Đọc maintenance
    S->>BRepo: listByFieldDate(fieldId, date)
    BRepo->>DB: Đọc booking của sân
    S->>BRepo: listByUser(userId)
    BRepo->>DB: Đọc booking của user
    S->>S: Kiểm tra trùng lịch
    S->>S: Tính basePrice và depositAmount
    S->>BRepo: create(...)
    BRepo->>DB: Insert booking vào schedules
    S->>BRepo: listByUser(userId)
    BRepo->>DB: Đọc lại lịch sử booking
    S->>Risk: buildAssessment(...)
    Risk-->>S: riskScore + riskLevel + reasons
    S->>BRepo: updateRisk(...)
    BRepo->>DB: Update risk fields
    S-->>API: Public booking
    API-->>FE: Trả booking đã tạo
    FE-->>U: Hiển thị đặt sân thành công
```

## 7. Sequence Diagram luồng xác nhận cọc và hủy booking

```mermaid
sequenceDiagram
    participant U as Người dùng
    participant FE as My Bookings
    participant API as Bookings API
    participant S as Bookings Service
    participant Repo as Bookings Repository
    participant DB as MySQL

    U->>FE: Bấm xác nhận cọc hoặc hủy

    alt Xác nhận cọc
        FE->>API: POST /api/bookings/:id/confirm-deposit
        API->>S: confirmDeposit(id, auth)
        S->>Repo: findById(id)
        Repo->>DB: Đọc booking
        S->>S: Kiểm tra owner + trạng thái + chưa kết thúc
        S->>Repo: updateStatus(id, deposited)
        Repo->>DB: Update status
        S-->>API: Public booking
        API-->>FE: Booking updated
    else Hủy booking
        FE->>API: POST /api/bookings/:id/cancel
        API->>S: cancelBooking(id, auth)
        S->>Repo: findById(id)
        Repo->>DB: Đọc booking
        S->>S: Kiểm tra owner + status cancellable + chưa kết thúc
        S->>Repo: updateStatus(id, cancelled)
        Repo->>DB: Update status
        S-->>API: Public booking
        API-->>FE: Booking updated
    end
```

## 8. Sequence Diagram luồng admin xử lý booking

```mermaid
sequenceDiagram
    participant A as Quản trị viên
    participant FE as Admin Page
    participant API as Admin Bookings API
    participant S as Bookings Service
    participant Repo as Bookings Repository
    participant Risk as Risk Service
    participant DB as MySQL

    A->>FE: Mở tab booking
    FE->>API: GET /api/admin/bookings
    API->>S: listAdminBookings(filters)
    S->>Repo: list()
    Repo->>DB: Đọc tất cả booking
    S->>Risk: refreshRiskAssessments(bookings)
    Risk->>DB: Update risk nếu cần
    S-->>API: Public bookings + risk + attention
    API-->>FE: Trả danh sách booking
    FE-->>A: Hiển thị badge Cần xử lý

    A->>FE: Chọn completed / forfeited / cancelled
    FE->>API: PUT /api/admin/bookings/:id/status
    API->>S: updateAdminStatus(id, status, auth)
    S->>Repo: findById(id)
    Repo->>DB: Đọc booking
    S->>S: Validate status
    S->>Repo: updateStatus(id, status, resolved fields)
    Repo->>DB: Update booking
    S-->>API: Public booking
    API-->>FE: Booking updated
```

## 9. Sequence Diagram luồng tạo bảo trì

```mermaid
sequenceDiagram
    participant A as Quản trị viên
    participant FE as Admin Maintenance Form
    participant API as Maintenances API
    participant S as Maintenances Service
    participant FRepo as Fields Repository
    participant BRepo as Bookings Repository
    participant MRepo as Maintenances Repository
    participant DB as MySQL

    A->>FE: Nhập thông tin bảo trì
    FE->>API: POST /api/admin/maintenances
    API->>S: createMaintenance(payload, auth)
    S->>FRepo: findById(fieldId)
    FRepo->>DB: Kiểm tra sân tồn tại
    S->>S: Validate date/mode/time_range
    S->>BRepo: listByFieldDate(fieldId, date)
    BRepo->>DB: Đọc booking trong ngày
    S->>S: Kiểm tra conflict với booking active

    alt Có conflict
        S-->>API: Error 409
        API-->>FE: Thông báo trùng booking
    else Không conflict
        S->>MRepo: create(...)
        MRepo->>DB: Insert maintenance vào schedules
        S-->>API: maintenance + conflictedBookings=[]
        API-->>FE: Lưu thành công
    end
```

## 10. Sequence Diagram luồng quản lý sân của admin

```mermaid
sequenceDiagram
    participant A as Quản trị viên
    participant FE as Admin Fields Tab
    participant API as Fields API
    participant S as Fields Service
    participant Repo as Fields Repository
    participant UP as Upload API
    participant DB as MySQL
    participant FS as uploads/

    A->>FE: Mở tab sân
    FE->>API: GET /api/fields
    API->>S: listFields()
    S->>Repo: list()
    Repo->>DB: Đọc fields
    API-->>FE: Danh sách sân

    opt Upload ảnh
        A->>FE: Chọn file ảnh
        FE->>UP: POST /api/uploads/image
        UP->>FS: Lưu file
        UP-->>FE: imageUrl
    end

    alt Tạo sân
        A->>FE: Nhập form tạo sân
        FE->>API: POST /api/fields
        API->>S: createField(payload)
        S->>S: Validate input
        S->>Repo: create(input)
        Repo->>DB: Insert field
        API-->>FE: Sân mới
    else Cập nhật sân
        A->>FE: Sửa form sân
        FE->>API: PUT /api/fields/:id
        API->>S: updateField(id, payload)
        S->>S: Validate input
        S->>Repo: update(id, input)
        Repo->>DB: Update field
        API-->>FE: Sân đã cập nhật
    else Xóa sân
        A->>FE: Xác nhận xóa
        FE->>API: DELETE /api/fields/:id
        API->>S: deleteField(id)
        S->>Repo: remove(id)
        Repo->>DB: Delete field
        API-->>FE: Message thành công
    end
```

## 11. Ghi chú ngắn

- `Use Case` dùng để mô tả actor và chức năng hệ thống
- `Sequence Diagram` dùng để mô tả chi tiết từng bước request đi qua frontend, backend, service và DB
- Các sơ đồ này bám theo code hiện tại, không phải bản giả định tương lai
