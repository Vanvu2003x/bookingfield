# SƠ ĐỒ HỆ THỐNG, LUỒNG NGHIỆP VỤ VÀ ERD

## 1. Sơ đồ hệ thống

```mermaid
flowchart LR
    U["Người dùng"] --> FE["Frontend Next.js"]
    A["Quản trị viên"] --> FE

    FE --> API["Backend Express API"]
    API --> AUTH["Auth / JWT"]
    API --> DB["MySQL + Drizzle ORM"]
    API --> UP["Thư mục uploads"]

    API --> MOD1["Module Auth"]
    API --> MOD2["Module Fields"]
    API --> MOD3["Module Bookings"]
    API --> MOD4["Module Maintenances"]
    API --> MOD5["Module Users"]
    API --> MOD6["Module Health"]

    MOD1 --> DB
    MOD2 --> DB
    MOD3 --> DB
    MOD4 --> DB
    MOD5 --> DB
```

## 2. Sơ đồ luồng nghiệp vụ chính

```mermaid
flowchart TD
    A["Người dùng đăng nhập"] --> B["Xem danh sách sân"]
    B --> C["Chọn ngày / xem slot trống"]
    C --> D["Tạo booking"]
    D --> E["Trạng thái: pending_deposit"]
    E --> F["Xác nhận cọc"]
    F --> G["Trạng thái: deposited"]
    G --> H["Admin xử lý"]
    H --> I["completed"]
    H --> J["forfeited"]
    H --> K["cancelled"]

    L["Admin tạo bảo trì"] --> M["Kiểm tra trùng booking"]
    M --> N["Lưu maintenance vào schedules"]
    N --> O["Slot hiển thị maintenance"]
```

## 3. Sơ đồ ERD

```mermaid
erDiagram
    USERS ||--o{ SCHEDULES : "tạo booking"
    USERS ||--o{ SCHEDULES : "admin xử lý"
    FIELDS ||--o{ SCHEDULES : "có lịch"

    USERS {
        int id PK
        string full_name
        string email
        string password_hash
        string role_name
        string provider
        timestamp created_at
        timestamp updated_at
    }

    FIELDS {
        int id PK
        string name
        string description
        string address
        decimal price_per_hour
        string image_url
        string open_time
        string close_time
        int slot_minutes
        string field_type
        timestamp created_at
        timestamp updated_at
    }

    SCHEDULES {
        int id PK
        int field_id FK
        string schedule_type
        string schedule_date
        string start_time
        string end_time
        int user_id FK
        decimal base_price
        decimal deposit_amount
        string status
        timestamp resolved_at
        int resolved_by_admin_id FK
        decimal risk_score
        string risk_level
        text risk_reasons
        timestamp risk_scored_at
        string maintenance_mode
        text maintenance_note
        int created_by_admin_id FK
        timestamp created_at
        timestamp updated_at
    }
```

## 4. Ghi chú ngắn

- `users`: lưu tài khoản `user` và `admin`
- `fields`: lưu thông tin sân bóng
- `schedules`: bảng trung tâm, chứa cả `booking` và `maintenance`
- `booking` và `maintenance` được phân biệt bằng `schedule_type`
