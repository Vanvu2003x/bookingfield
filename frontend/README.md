# Frontend San Phui Booking

Đây là phần giao diện người dùng và quản trị của hệ thống đặt sân bóng phủi, được xây dựng bằng Next.js App Router.

## Công nghệ sử dụng

- Next.js 16
- React 19
- TypeScript
- Ant Design

## Cách chạy

Từ thư mục gốc của project:

```bash
npm run dev:frontend
```

Hoặc chạy trực tiếp trong thư mục `frontend`:

```bash
npm run dev
```

Sau đó mở [http://localhost:3000](http://localhost:3000).

## Build production

```bash
npm run build
```

## Kiểm tra lint

```bash
npm run lint
```

## Biến môi trường

Tạo file `frontend/.env.local` và khai báo địa chỉ backend, ví dụ:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000/api
```

## Cấu trúc thư mục chính

```text
frontend/src
|-- app
|   |-- page.tsx
|   |-- fields
|   |-- my-bookings
|   |-- admin
|   |-- account
|   |-- login
|   `-- register
|-- components
|   `-- site-shell.tsx
`-- lib
    |-- api-client.ts
    `-- client-auth.ts
```

## Các màn hình chính

- Trang chủ giới thiệu dịch vụ và điều hướng nhanh
- Trang danh sách sân và khung giờ trống
- Trang booking của tôi
- Trang tài khoản
- Trang đăng nhập, đăng ký
- Trang quản trị cho admin

## Ghi chú

- Frontend gọi API qua `frontend/src/lib/api-client.ts`
- Trạng thái xác thực phía client được quản lý trong `client-auth.ts`
- Trang admin đã tích hợp cột rủi ro bỏ cọc, badge `Cần xử lý` và các thao tác nhanh cho booking
