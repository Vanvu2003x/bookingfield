# San Phui Booking Monorepo

Monorepo này triển khai hệ thống đặt sân bóng phủi cho một cơ sở, gồm:

- `frontend`: Next.js App Router + TypeScript
- `backend`: Express + JavaScript + Drizzle ORM + MySQL

## Chức năng chính

- Đăng ký, đăng nhập, quản lý hồ sơ người dùng
- Phân quyền `user` và `admin`
- Xem danh sách sân, xem khung giờ trống theo ngày
- Tạo booking, xác nhận cọc, hủy booking
- Tạo và quản lý lịch bảo trì sân
- Cảnh báo admin với chấm điểm rủi ro bỏ cọc

## Công nghệ sử dụng

- Frontend: Next.js, React, TypeScript, Ant Design
- Backend: Express 5, JWT, bcryptjs, multer
- Cơ sở dữ liệu: MySQL 8, Drizzle ORM, drizzle-kit

## Yêu cầu môi trường

- Node.js 20 trở lên
- MySQL 8
- npm

## Cách chạy local

1. Cài dependency:
   - `npm install`
2. Tạo file môi trường:
   - tạo `backend/.env`
   - tạo `frontend/.env.local`
3. Tạo database MySQL rỗng, ví dụ `football_booking`
4. Đồng bộ schema:
   - `npm run db:push -w backend`
5. Seed dữ liệu mẫu:
   - `npm run db:seed:sample -w backend`
6. Chạy toàn bộ project:
   - `npm run dev`

## Tài khoản mẫu

- Admin mặc định:
  - `admin@sanphui.vn`
- Các tài khoản seed mẫu:
  - `seed.stable1@demo.local`
  - `seed.stable2@demo.local`
  - `seed.normal1@demo.local`
  - `seed.normal2@demo.local`
  - `seed.risky1@demo.local`
  - `seed.risky2@demo.local`
  - `seed.new1@demo.local`
  - `seed.new2@demo.local`
- Mật khẩu mặc định cho bộ seed mẫu:
  - `Password123`

## Script thường dùng

- Chạy cả frontend và backend:
  - `npm run dev`
- Chạy riêng frontend:
  - `npm run dev:frontend`
- Chạy riêng backend:
  - `npm run dev:backend`
- Build toàn bộ:
  - `npm run build`
- Test backend:
  - `npm run test`

## Script backend

- Đồng bộ schema:
  - `npm run db:push -w backend`
- Tạo dữ liệu mẫu:
  - `npm run db:seed:sample -w backend`
- Chạy test:
  - `npm run test -w backend`

## Cấu trúc thư mục

```text
.
|-- backend
|   |-- src
|   |   |-- core
|   |   |-- db
|   |   |-- modules
|   |   `-- test
|   `-- package.json
|-- frontend
|   |-- public
|   |-- src
|   |   |-- app
|   |   |-- components
|   |   `-- lib
|   `-- package.json
`-- output
```

## API chính

- Health:
  - `GET /api/health`
- Auth:
  - `POST /api/auth/register`
  - `POST /api/auth/login`
  - `GET /api/auth/me`
- Fields:
  - `GET /api/fields`
  - `GET /api/fields/:fieldId`
  - `GET /api/fields/:fieldId/slots`
- Bookings:
  - `POST /api/bookings`
  - `GET /api/bookings/me`
  - `POST /api/bookings/:bookingId/confirm-deposit`
  - `POST /api/bookings/:bookingId/cancel`
- Admin bookings:
  - `GET /api/admin/bookings`
  - `PUT /api/admin/bookings/:bookingId/status`
- Admin maintenances:
  - `GET /api/admin/maintenances`
  - `POST /api/admin/maintenances`
  - `PUT /api/admin/maintenances/:maintenanceId`
  - `DELETE /api/admin/maintenances/:maintenanceId`

## Ghi chú

- Dữ liệu booking và maintenance được gom chung trong bảng `schedules`
- Risk scoring hiện là phiên bản heuristic để hỗ trợ admin phát hiện ca có nguy cơ bỏ cọc
- Bộ seed mẫu đã có sẵn nhiều nhóm người dùng để kiểm tra giao diện admin và logic cảnh báo
