# BÁO CÁO CHI TIẾT TOÀN BỘ CHỨC NĂNG HỆ THỐNG SÂN PHỦI

## 1. Mục đích tài liệu

Tài liệu này mô tả chi tiết toàn bộ chức năng đang có trong hệ thống `Sân Phủi`, bám sát code hiện tại của project.

Tài liệu dùng được cho:

- báo cáo đồ án
- tài liệu thuyết minh chức năng
- tài liệu bàn giao dự án
- khung để chuyển sang Word hoặc slide

Điểm khác của file này so với bản báo cáo tổng quan:

- đi vào từng chức năng nhỏ
- mô tả cả frontend, backend và database
- nêu rõ actor, API, dữ liệu vào ra, validate, lỗi và luồng xử lý

---

## 2. Phạm vi hệ thống hiện tại

Hệ thống hiện tại có các nhóm chức năng chính:

1. Chức năng công khai và marketing
2. Chức năng xác thực và tài khoản
3. Chức năng xem sân và chọn khung giờ
4. Chức năng đặt sân
5. Chức năng theo dõi booking của người dùng
6. Chức năng quản trị sân
7. Chức năng quản trị booking
8. Chức năng quản trị bảo trì
9. Chức năng quản trị người dùng
10. Chức năng upload ảnh sân
11. Chức năng cảnh báo rủi ro bỏ cọc
12. Chức năng health check và seed dữ liệu

Lưu ý:

- thư mục `ml` và `payments` hiện chưa được mount route trong backend
- vì vậy các chức năng ML thật và thanh toán thật chưa phải phần hoạt động chính ở phiên bản hiện tại

---

## 3. Kiến trúc tổng thể

```mermaid
flowchart LR
    U["Người dùng"] --> FE["Frontend Next.js"]
    A["Admin"] --> FE
    FE --> API["Backend Express API"]
    API --> DB["MySQL + Drizzle ORM"]
    API --> FS["uploads/"]
```

### 3.1. Frontend

- xây bằng Next.js App Router
- chia thành các page theo chức năng
- gọi API qua `apiFetch()`
- lưu access token ở `localStorage`

### 3.2. Backend

- xây bằng Express 5
- chia theo module
- mỗi module thường có:
  - `routes`
  - `controller`
  - `service`
  - `repository`

### 3.3. Database

Hệ thống hiện dùng 3 bảng chính:

- `users`
- `fields`
- `schedules`

Trong đó:

- `booking` và `maintenance` cùng lưu trong `schedules`

---

## 4. Tác nhân sử dụng hệ thống

### 4.1. Người dùng thường

Có thể:

- đăng ký tài khoản
- đăng nhập
- xem danh sách sân
- xem khung giờ trống
- tạo booking
- xác nhận cọc
- hủy booking
- xem booking của mình
- cập nhật tên hiển thị
- đổi mật khẩu
- quên mật khẩu và đặt lại mật khẩu

### 4.2. Quản trị viên

Ngoài các chức năng của user, admin còn có thể:

- truy cập trang quản trị
- tạo, sửa, xóa sân
- upload ảnh sân
- xem toàn bộ booking
- lọc booking theo ngày, sân, trạng thái
- đánh dấu booking hoàn tất, hủy hoặc bỏ cọc
- xem cảnh báo booking rủi ro cao
- tạo, sửa, xóa lịch bảo trì
- xem danh sách user
- đổi role user
- xóa user

---

## 5. Cấu trúc dữ liệu cốt lõi

## 5.1. Bảng `users`

Lưu tài khoản hệ thống.

Các cột quan trọng:

- `id`
- `full_name`
- `email`
- `password_hash`
- `role_name`
- `provider`
- `created_at`
- `updated_at`

Ý nghĩa:

- `role_name`: `user` hoặc `admin`
- `provider`: `password`, `google`, `mock`

## 5.2. Bảng `fields`

Lưu thông tin sân bóng.

Các cột quan trọng:

- `id`
- `name`
- `description`
- `address`
- `price_per_hour`
- `image_url`
- `open_time`
- `close_time`
- `slot_minutes`
- `field_type`

## 5.3. Bảng `schedules`

Lưu cả booking lẫn maintenance.

Các cột chung:

- `id`
- `field_id`
- `schedule_type`
- `schedule_date`
- `start_time`
- `end_time`
- `created_at`
- `updated_at`

Nhóm cột booking:

- `user_id`
- `base_price`
- `deposit_amount`
- `status`
- `resolved_at`
- `resolved_by_admin_id`
- `risk_score`
- `risk_level`
- `risk_reasons`
- `risk_scored_at`

Nhóm cột maintenance:

- `maintenance_mode`
- `maintenance_note`
- `created_by_admin_id`

---

## 6. Danh sách route đang hoạt động

### 6.1. Route công khai hoặc user

- `GET /api/health`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/mock-login`
- `GET /api/auth/me`
- `PUT /api/auth/profile`
- `POST /api/auth/logout`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`
- `POST /api/auth/change-password`
- `GET /api/auth/oauth/google/start`
- `GET /api/auth/oauth/google/callback`
- `GET /api/fields`
- `GET /api/fields/:fieldId/slots`
- `GET /api/bookings/me`
- `GET /api/bookings/my`
- `POST /api/bookings`
- `POST /api/bookings/:bookingId/confirm-deposit`
- `POST /api/bookings/:bookingId/cancel`

### 6.2. Route chỉ dành cho admin

- `POST /api/fields`
- `PUT /api/fields/:fieldId`
- `DELETE /api/fields/:fieldId`
- `POST /api/uploads/image`
- `GET /api/users`
- `PUT /api/users/:id/role`
- `DELETE /api/users/:id`
- `GET /api/admin/bookings`
- `PUT /api/admin/bookings/:bookingId/status`
- `GET /api/admin/maintenances`
- `POST /api/admin/maintenances`
- `PUT /api/admin/maintenances/:maintenanceId`
- `DELETE /api/admin/maintenances/:maintenanceId`

---

## 7. Nhóm chức năng công khai và marketing

## 7.1. Trang chủ

### Mục tiêu

- giới thiệu hệ thống
- điều hướng người dùng đến khu vực đặt sân
- tạo nhận diện thương hiệu

### Nội dung chính

- hero banner
- mô tả lợi ích của hệ thống
- section trải nghiệm đặt sân
- CTA đăng ký và đặt sân

### Actor

- mọi người dùng, không cần đăng nhập

---

## 7.2. Trang giới thiệu

### Mục tiêu

- giải thích định hướng sản phẩm
- mô tả cách vận hành của hệ thống
- tăng độ tin cậy cho người xem

### Nội dung chính

- giới thiệu giá trị sản phẩm
- nguyên tắc vận hành
- timeline triển khai thực tế

---

## 7.3. Trang liên hệ

### Mục tiêu

- cung cấp hotline, email, thời gian hỗ trợ
- cho phép khách hàng để lại nhu cầu

### Nội dung chính

- thông tin liên hệ
- form nhu cầu
- CTA điều hướng sang trang đặt sân hoặc giới thiệu

Lưu ý:

- form hiện tại dùng `mailto`
- chưa lưu dữ liệu liên hệ vào DB

---

## 8. Nhóm chức năng xác thực và tài khoản

## 8.1. Đăng ký tài khoản

### Actor

- người dùng mới

### Màn hình

- `/register`

### Dữ liệu nhập

- `fullName`
- `email`
- `password`
- `confirmPassword`

### Luồng frontend

1. user nhập form
2. frontend kiểm tra `password === confirmPassword`
3. gọi `POST /api/auth/register`
4. nếu thành công:
   - lưu `accessToken`
   - toast thành công
   - chuyển sang `/fields`

### Luồng backend

1. validate họ tên tối thiểu 2 ký tự
2. validate email đúng format
3. validate password tối thiểu 8 ký tự
4. kiểm tra email đã tồn tại chưa
5. băm mật khẩu bằng bcrypt
6. tạo user mới với:
   - `roleName = user`
   - `provider = password`
7. ký JWT
8. trả về `accessToken + user`

### Lỗi thường gặp

- email sai format
- password ngắn
- email đã tồn tại
- password xác nhận không khớp

---

## 8.2. Đăng nhập bằng email và mật khẩu

### Actor

- user hoặc admin đã có tài khoản

### Màn hình

- `/login`

### Dữ liệu nhập

- `email`
- `password`

### Luồng frontend

1. user submit form
2. gọi `POST /api/auth/login`
3. nếu thành công:
   - lưu token vào `localStorage`
   - toast thành công
   - chuyển sang `/fields`

### Luồng backend

1. validate email
2. validate password
3. tìm user theo email
4. nếu user không tồn tại:
   - trả `401`
5. nếu user không có `passwordHash`:
   - báo tài khoản này dùng OAuth
6. so sánh bcrypt
7. nếu đúng thì ký JWT và trả access token

### Dữ liệu lưu phía client

- key: `sanphui_access_token`

---

## 8.3. Đăng nhập Google OAuth

### Actor

- user muốn đăng nhập bằng tài khoản Google

### Màn hình liên quan

- `/login`
- `/auth/callback`
- `/auth/error`

### Luồng tổng quát

1. user bấm `Đăng nhập bằng Google`
2. frontend mở URL backend `/auth/oauth/google/start`
3. backend redirect sang Google
4. Google redirect về callback backend
5. backend đổi `code` lấy access token Google
6. backend đọc profile Google
7. backend:
   - tìm user theo email
   - nếu chưa có thì tạo mới
8. backend ký JWT nội bộ
9. backend redirect về frontend `/auth/callback?accessToken=...`
10. frontend lưu token và chuyển về `/fields`

### Trường hợp lỗi

- callback thiếu token
- Google trả lỗi
- backend không đổi được token
- backend không đọc được profile

---

## 8.4. Lấy thông tin user hiện tại

### Actor

- user đã đăng nhập

### API

- `GET /api/auth/me`

### Mục đích

- đồng bộ lại user hiện tại từ token
- hiển thị header và role đúng trên giao diện

### Luồng

1. frontend gọi API kèm `Authorization: Bearer <token>`
2. `authGuard` verify JWT
3. backend đọc `sub` từ token
4. query lại user từ bảng `users`
5. trả về public user object

### Nơi dùng

- `SiteShell`
- trang tài khoản

---

## 8.5. Cập nhật hồ sơ người dùng

### Actor

- user đã đăng nhập

### Màn hình

- `/account`

### API

- `PUT /api/auth/profile`

### Dữ liệu cập nhật

- chỉ cập nhật `fullName`

### Luồng

1. frontend lấy `fullName` mới
2. kiểm tra tên có ít nhất 2 ký tự
3. nếu không đổi thì báo người dùng
4. gọi API update
5. backend validate lại tên
6. update bảng `users`
7. trả user mới
8. frontend phát event `auth:profile-updated`
9. `SiteShell` đồng bộ lại tên hiển thị

### Lưu ý

- email và role không cho sửa ở trang này

---

## 8.6. Đăng xuất

### Actor

- user đã đăng nhập

### API

- `POST /api/auth/logout`

### Luồng

1. frontend gọi API logout
2. backend trả message `Logged out.`
3. frontend xóa token ở `localStorage`
4. header trở về trạng thái khách

### Lưu ý

- hiện tại logout là client-side token removal
- chưa có refresh token blacklist

---

## 8.7. Quên mật khẩu

### Actor

- user quên mật khẩu

### Màn hình

- `/forgot-password`

### API

- `POST /api/auth/forgot-password`

### Dữ liệu nhập

- `email`

### Luồng backend

1. validate email
2. tìm user theo email
3. nếu không có user:
   - vẫn trả message chung
4. nếu có user:
   - tạo token reset ngẫu nhiên
   - set hạn dùng 15 phút
   - lưu token vào `Map()` trong memory
   - xóa token reset cũ của user

### Dữ liệu trả về

- `message`
- `resetToken`
- `expiresAt`

### Lưu ý

- hiện tại reset token phục vụ local/dev
- token chưa lưu DB, đang lưu trong memory backend

---

## 8.8. Đặt lại mật khẩu

### Actor

- user đã có reset token

### Màn hình

- `/reset-password`

### API

- `POST /api/auth/reset-password`

### Dữ liệu nhập

- `email`
- `resetToken`
- `newPassword`

### Luồng backend

1. validate email
2. validate mật khẩu mới
3. kiểm tra độ dài token
4. tìm token trong memory
5. kiểm tra token hết hạn chưa
6. kiểm tra token có đúng user không
7. băm mật khẩu mới
8. update `passwordHash`
9. xóa reset token đã dùng

---

## 8.9. Đổi mật khẩu

### Actor

- user đã đăng nhập

### Màn hình

- `/change-password`

### API

- `POST /api/auth/change-password`

### Dữ liệu nhập

- `currentPassword`
- `newPassword`

### Luồng frontend

1. user nhập mật khẩu hiện tại
2. nhập mật khẩu mới
3. nhập xác nhận mật khẩu mới
4. frontend kiểm tra 2 mật khẩu mới khớp nhau
5. gọi API

### Luồng backend

1. validate `currentPassword`
2. validate `newPassword`
3. không cho mật khẩu mới trùng mật khẩu cũ
4. xác thực user từ token
5. kiểm tra tài khoản có `passwordHash`
6. so sánh mật khẩu hiện tại bằng bcrypt
7. băm mật khẩu mới
8. update DB
9. xóa reset token cũ của user

---

## 8.10. Mock login

### Actor

- người phát triển hoặc người demo local

### Màn hình

- `/mock-login`

### API

- `POST /api/auth/mock-login`

### Mục tiêu

- tạo nhanh user local để test giao diện
- có thể chọn role `user` hoặc `admin`

### Luồng backend

1. validate email, họ tên
2. nếu role không hợp lệ thì fallback về `user`
3. nếu email chưa tồn tại:
   - tạo user mới với `provider = mock`
4. nếu email đã có nhưng role khác:
   - update role
5. ký JWT và trả token

---

## 9. Nhóm chức năng sân

## 9.1. Xem danh sách sân

### Actor

- mọi người dùng

### Màn hình

- `/fields`

### API

- `GET /api/fields`

### Dữ liệu trả về

- danh sách tất cả sân trong bảng `fields`

### Thông tin hiển thị

- tên sân
- mô tả
- địa chỉ
- giá theo giờ
- ảnh
- giờ mở cửa và đóng cửa
- thời lượng mỗi ca

---

## 9.2. Lọc và sắp xếp danh sách sân

### Actor

- mọi người dùng

### Bộ lọc frontend

- từ khóa
- giá tối thiểu
- giá tối đa
- sắp xếp:
  - tên tăng dần
  - tên giảm dần
  - giá tăng dần
  - giá giảm dần

### Lưu ý

- bộ lọc hiện làm phía frontend sau khi tải danh sách sân

---

## 9.3. Xem khung giờ trống của sân

### Actor

- user đã đăng nhập hoặc khách

### API

- `GET /api/fields/:fieldId/slots?date=YYYY-MM-DD`

### Dữ liệu đầu vào

- `fieldId`
- `date`

### Luồng backend

1. kiểm tra `fieldId` hợp lệ
2. tìm sân
3. validate ngày
4. lấy:
   - `openTime`
   - `closeTime`
   - `slotMinutes`
5. lấy booking của sân trong ngày
6. lấy maintenance của sân trong ngày
7. sinh từng slot từ giờ mở đến giờ đóng
8. gán trạng thái:
   - `available`
   - `booked`
   - `maintenance`

### Ý nghĩa

- slot không lưu sẵn ở DB
- slot được tính động theo dữ liệu hiện tại

---

## 9.4. Điều kiện để slot là `maintenance`

### Trường hợp maintenance `day`

- toàn bộ slot trong ngày là `maintenance`

### Trường hợp maintenance `time_range`

- chỉ slot nào overlap khoảng giờ bảo trì mới là `maintenance`

---

## 9.5. Điều kiện để slot là `booked`

Slot được xem là `booked` nếu overlap với booking có status đang chặn lịch.

Các status đang chặn lịch:

- `pending_deposit`
- `deposited`

Các status không còn chặn lịch:

- `completed`
- `cancelled`
- `forfeited`

---

## 9.6. Tạo sân mới

### Actor

- admin

### API

- `POST /api/fields`

### Điều kiện

- phải có token hợp lệ
- role phải là `admin`

### Dữ liệu đầu vào

- `name`
- `description`
- `address`
- `pricePerHour`
- `imageUrl`
- `openTime`
- `closeTime`
- `slotMinutes`

### Validate

- tên ít nhất 2 ký tự
- mô tả ít nhất 10 ký tự
- địa chỉ ít nhất 5 ký tự
- giá > 0
- `slotMinutes` là số nguyên dương
- `openTime < closeTime`
- thời gian hoạt động đủ tạo ít nhất 1 ca

### Dữ liệu sinh thêm

- `fieldType` mặc định là `Sân 7`
- `imageUrl` mặc định nếu không có

---

## 9.7. Cập nhật sân

### Actor

- admin

### API

- `PUT /api/fields/:fieldId`

### Chức năng

- sửa toàn bộ dữ liệu sân

### Quy trình

1. xác thực admin
2. parse `fieldId`
3. validate payload giống tạo sân
4. update bảng `fields`
5. query lại và trả object mới

### Trường hợp lỗi

- mã sân không hợp lệ
- không tìm thấy sân
- dữ liệu đầu vào sai

---

## 9.8. Xóa sân

### Actor

- admin

### API

- `DELETE /api/fields/:fieldId`

### Luồng

1. xác thực admin
2. kiểm tra sân có tồn tại không
3. nếu có thì xóa
4. trả message thành công

### Ghi chú

- `field_id` trong `schedules` có `onDelete: cascade`
- nên khi xóa sân, dữ liệu schedule liên quan cũng bị ảnh hưởng theo ràng buộc

---

## 9.9. Upload ảnh sân

### Actor

- admin

### API

- `POST /api/uploads/image`

### Mục đích

- upload ảnh để gắn cho sân

### Điều kiện

- phải là admin

### Kiểm tra file

- chỉ chấp nhận:
  - JPG
  - PNG
  - WEBP
  - GIF
- dung lượng tối đa 5MB

### Kết quả

- file được lưu trong thư mục `uploads`
- backend trả:
  - `imageUrl`
  - `fileName`

---

## 10. Nhóm chức năng booking

## 10.1. Tạo booking

### Actor

- user đã đăng nhập

### API

- `POST /api/bookings`

### Dữ liệu đầu vào

- `fieldId`
- `bookingDate`
- `startTime`

### Luồng backend

1. lấy `userId` từ token
2. tìm sân
3. tính `startMinutes`, `endMinutes`, `endTime`
4. kiểm tra khung giờ có nằm trong giờ hoạt động không
5. kiểm tra `startTime` có đúng bước nhảy slot không
6. kiểm tra trùng maintenance
7. kiểm tra trùng booking của sân
8. kiểm tra user có booking trùng giờ không
9. tính:
   - `basePrice`
   - `depositAmount = 30%`
10. tạo booking mới với status `pending_deposit`
11. tính risk score
12. update risk vào record booking

### Trường hợp lỗi

- khung giờ ngoài giờ hoạt động
- khung giờ không khớp cấu hình sân
- trùng maintenance
- đã có người đặt
- user tự đặt trùng với booking khác của chính mình

---

## 10.2. Xem booking của tôi

### Actor

- user đã đăng nhập

### Màn hình

- `/my-bookings`

### API

- `GET /api/bookings/me`
- alias: `GET /api/bookings/my`

### Dữ liệu hiển thị

- mã booking
- ngày
- khung giờ
- tiền sân
- tiền cọc
- trạng thái

### Bộ lọc giao diện

- tất cả
- chờ cọc
- đã cọc
- hoàn tất
- đã hủy
- bỏ cọc

---

## 10.3. Xác nhận cọc

### Actor

- chủ booking hoặc admin

### API

- `POST /api/bookings/:bookingId/confirm-deposit`

### Điều kiện

- booking phải đang ở trạng thái `pending_deposit`
- booking chưa kết thúc
- user phải là chủ booking hoặc admin

### Kết quả

- status đổi sang `deposited`

---

## 10.4. Hủy booking

### Actor

- chủ booking hoặc admin

### API

- `POST /api/bookings/:bookingId/cancel`

### Điều kiện

- user phải là chủ booking hoặc admin
- booking phải thuộc nhóm được hủy:
  - `pending_deposit`
  - `deposited`
- booking chưa kết thúc

### Kết quả

- status đổi sang `cancelled`

---

## 10.5. Danh sách booking cho admin

### Actor

- admin

### API

- `GET /api/admin/bookings`

### Bộ lọc

- `fieldId`
- `date`
- `status`

### Dữ liệu trả về

- dữ liệu booking cơ bản
- risk score
- risk level
- risk reasons
- `needsAttention`
- `attentionType`

### Tác dụng

- admin nhìn được toàn bộ booking
- thấy booking nào nguy cơ cao hoặc quá hạn chưa xử lý

---

## 10.6. Admin cập nhật trạng thái booking

### Actor

- admin

### API

- `PUT /api/admin/bookings/:bookingId/status`

### Status hợp lệ

- `pending_deposit`
- `deposited`
- `completed`
- `cancelled`
- `forfeited`

### Logic bổ sung

Nếu status thuộc nhóm đã resolve:

- `completed`
- `forfeited`

thì backend sẽ tự gắn:

- `resolvedAt`
- `resolvedByAdminId`

Nếu status không thuộc nhóm resolve:

- xóa `resolvedAt`
- xóa `resolvedByAdminId`

---

## 10.7. Chấm điểm rủi ro bỏ cọc

### Mục tiêu

- hỗ trợ admin nhận biết booking dễ bỏ cọc
- không thay thế hoàn toàn quyết định của admin

### Công thức hiện tại

Điểm nền:

- `0.18`

Cộng thêm:

- `+0.22` nếu chưa có booking hoàn tất trước đó
- `+0.20` cho mỗi booking `forfeited` trước đó, tối đa 2
- `+0.10` cho mỗi booking `cancelled` trước đó, tối đa 3
- `+0.18` nếu đặt sát giờ dưới 6 tiếng
- `+0.08` nếu đặt trong vòng 24 giờ
- `+0.12` nếu có booking active khác cùng ngày

Trừ:

- `-0.05` cho mỗi booking hoàn tất trước đó, tối đa 4

Clamp:

- tối thiểu `0.02`
- tối đa `0.98`

### Mức rủi ro

- `low` nếu `< 0.40`
- `medium` nếu `0.40 - 0.69`
- `high` nếu `>= 0.70`

### Lý do giải thích

Lưu tối đa 3 lý do mạnh nhất, ví dụ:

- có lịch sử bỏ cọc
- tài khoản chưa có lịch sử hoàn tất
- đặt sân sát giờ
- có booking khác cùng ngày
- từng hủy booking

---

## 10.8. Định nghĩa booking cần chú ý

Booking được xem là `needsAttention = true` nếu:

- status là `deposited`
- chưa có `resolvedAt`
- đã quá `endTime + 60 phút`

### Attention type

- `overdue_unresolved`
- `high_risk`
- hoặc `null`

---

## 11. Nhóm chức năng bảo trì

## 11.1. Xem danh sách bảo trì

### Actor

- admin

### API

- `GET /api/admin/maintenances`

### Bộ lọc

- `fieldId`
- `date`

### Dữ liệu trả về

- id
- fieldId
- fieldName
- date
- mode
- startTime
- endTime
- note
- createdByAdminId

---

## 11.2. Tạo lịch bảo trì

### Actor

- admin

### API

- `POST /api/admin/maintenances`

### Dữ liệu đầu vào

- `fieldId`
- `date`
- `mode`
- `startTime`
- `endTime`
- `note`

### Mode hợp lệ

- `day`
- `time_range`

### Validate

- `fieldId` phải hợp lệ
- sân phải tồn tại
- ngày đúng format
- mode hợp lệ
- nếu `time_range`:
  - `startTime` hợp lệ
  - `endTime` hợp lệ
  - `startTime < endTime`

### Kiểm tra xung đột

Hệ thống sẽ tìm booking đang chặn lịch của sân trong ngày đó.

Nếu:

- maintenance `day`
  - chỉ cần có booking active là bị conflict

Nếu:

- maintenance `time_range`
  - booking active nào overlap thời gian sẽ bị conflict

### Kết quả nếu conflict

- trả `409`
- thông báo có bao nhiêu booking bị trùng
- nêu rõ danh sách id booking trùng

---

## 11.3. Cập nhật lịch bảo trì

### Actor

- admin

### API

- `PUT /api/admin/maintenances/:maintenanceId`

### Luồng

1. kiểm tra maintenance tồn tại
2. validate payload mới
3. kiểm tra conflict với booking active
4. nếu không conflict thì update

---

## 11.4. Xóa lịch bảo trì

### Actor

- admin

### API

- `DELETE /api/admin/maintenances/:maintenanceId`

### Luồng

1. kiểm tra maintenance tồn tại
2. xóa record
3. trả message thành công

---

## 12. Nhóm chức năng quản trị người dùng

## 12.1. Xem danh sách user

### Actor

- admin

### API

- `GET /api/users`

### Dữ liệu trả về

- danh sách user đã bỏ `passwordHash`

### Giao diện admin có thêm

- tìm theo tên hoặc email
- lọc role
- phân trang frontend

---

## 12.2. Cập nhật role user

### Actor

- admin

### API

- `PUT /api/users/:id/role`

### Role hợp lệ

- `user`
- `admin`

### Ràng buộc

- admin không được tự đổi role của chính mình

### Lỗi thường gặp

- role không hợp lệ
- user không tồn tại
- tự đổi role bản thân

---

## 12.3. Xóa user

### Actor

- admin

### API

- `DELETE /api/users/:id`

### Ràng buộc

- admin không được xóa chính mình

### Kết quả

- xóa user khỏi DB
- xóa reset token đang giữ trong memory của user đó

---

## 13. Nhóm chức năng giao diện admin

## 13.1. Quản trị sân

Admin page có tab `Sân bóng`, cho phép:

- xem danh sách sân
- mở modal thêm sân
- sửa sân
- xóa sân
- mở modal bảo trì theo từng sân
- upload ảnh sân

---

## 13.2. Quản trị booking

Admin page có tab `Booking`, cho phép:

- xem toàn bộ booking
- lọc theo sân
- lọc theo ngày
- lọc theo trạng thái
- xem risk score
- xem lý do rủi ro
- xem badge `Cần xử lý`
- đánh dấu nhanh:
  - hoàn thành
  - bỏ cọc
  - hủy

Các dòng booking được tô nổi nếu:

- `needsAttention = true`
- hoặc `riskLevel = high`

---

## 13.3. Quản trị user

Admin page có tab `User`, cho phép:

- xem danh sách user
- tìm theo tên hoặc email
- lọc theo vai trò
- phân trang
- đổi role user
- xóa user

---

## 14. Nhóm chức năng giao diện user

## 14.1. Trang tài khoản

Cho phép:

- xem họ tên, email, vai trò
- đổi tên hiển thị
- đi nhanh sang:
  - booking của tôi
  - đổi mật khẩu
  - đặt sân
  - liên hệ

---

## 14.2. Trang booking của tôi

Cho phép:

- xem toàn bộ booking của bản thân
- lọc theo trạng thái
- hủy booking nếu còn hủy được

---

## 14.3. Trang đổi mật khẩu

Cho phép:

- nhập mật khẩu hiện tại
- nhập mật khẩu mới
- xác nhận mật khẩu mới

---

## 14.4. Trang quên mật khẩu

Cho phép:

- nhập email
- lấy reset token dev

---

## 14.5. Trang đặt lại mật khẩu

Cho phép:

- nhập email
- nhập reset token
- nhập mật khẩu mới

---

## 15. Chức năng health check

### Actor

- hệ thống hoặc developer

### API

- `GET /api/health`

### Dữ liệu trả về

- `status`
- `env`
- `uptimeSeconds`
- `timestamp`

### Mục đích

- kiểm tra backend còn hoạt động không
- dùng cho debug hoặc monitoring cơ bản

---

## 16. Chức năng seed dữ liệu mẫu

### Mục tiêu

- giúp demo nhanh
- có dữ liệu để test risk scoring và dashboard admin

### Script

- `npm run db:seed:sample -w backend`

### Dữ liệu tạo ra

- admin mặc định
- 2 sân mặc định nếu DB chưa có
- nhóm user mẫu
- nhiều booking với các trạng thái khác nhau
- maintenance mẫu
- risk score mẫu

### Tác dụng

- giúp xem ngay các ca:
  - booking bình thường
  - booking rủi ro cao
  - booking overdue unresolved
  - user có lịch sử bỏ cọc

---

## 17. Danh sách lỗi nghiệp vụ quan trọng

## 17.1. Auth

- email không hợp lệ
- password ngắn hơn 8 ký tự
- email đã tồn tại
- email hoặc password sai
- tài khoản OAuth nhưng login bằng password
- token hết hạn

## 17.2. Fields

- mã sân không hợp lệ
- không tìm thấy sân
- giờ mở cửa và đóng cửa sai
- slotMinutes không hợp lệ
- giá <= 0

## 17.3. Bookings

- đặt ngoài giờ hoạt động
- đặt lệch bước slot
- trùng maintenance
- trùng booking của sân
- trùng booking của chính user
- booking đã kết thúc nên không thể thao tác
- không được hủy ở trạng thái hiện tại

## 17.4. Maintenances

- mã sân bảo trì không hợp lệ
- ngày bảo trì sai
- giờ bảo trì sai
- maintenance trùng booking active

## 17.5. Users

- không được tự đổi role
- không được tự xóa bản thân
- role không hợp lệ

## 17.6. Uploads

- file sai định dạng
- file vượt 5MB
- không có file hợp lệ

---

## 18. Điểm mạnh của thiết kế hiện tại

1. Dùng 1 bảng `schedules` để gom booking và maintenance
2. Phân tầng backend rõ ràng theo route, controller, service, repository
3. Role `user/admin` đơn giản, dễ quản lý
4. Slot được tính động, luôn bám dữ liệu thật
5. Có risk scoring và cảnh báo admin
6. Có seed dữ liệu mẫu để demo và kiểm thử

---

## 19. Hạn chế hiện tại

1. Chưa có thanh toán thật
2. Chưa có refresh token an toàn hơn
3. Reset token hiện đang lưu memory, chưa lưu DB
4. Chưa có module thông báo email hoặc Zalo
5. Chưa có dashboard doanh thu và báo cáo tổng hợp
6. Upload file mới dừng ở ảnh sân

---

## 20. Gợi ý trình bày trong báo cáo đồ án

Nếu dùng tài liệu này cho báo cáo hoặc thuyết trình, nên trình bày theo thứ tự:

1. Bài toán thực tế
2. Tác nhân sử dụng hệ thống
3. Kiến trúc tổng thể
4. Thiết kế cơ sở dữ liệu
5. Nhóm chức năng xác thực
6. Nhóm chức năng sân
7. Nhóm chức năng booking
8. Nhóm chức năng admin
9. Phần risk scoring bỏ cọc
10. Hạn chế và hướng phát triển

---

## 21. Kết luận

Phiên bản hiện tại của `Sân Phủi` đã có đầy đủ các chức năng cốt lõi của một hệ thống đặt sân thực tế:

- có xác thực
- có phân quyền
- có quản lý sân
- có xem slot trống
- có đặt sân
- có theo dõi booking
- có bảo trì
- có quản trị người dùng
- có cơ chế hỗ trợ ra quyết định bằng chấm điểm rủi ro bỏ cọc

Đây là một nền tảng đủ tốt để:

- trình bày như một đồ án hoàn chỉnh
- demo nghiệp vụ thực tế
- tiếp tục mở rộng thành sản phẩm lớn hơn trong giai đoạn sau
