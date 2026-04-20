# LUỒNG ĐĂNG NHẬP CHI TIẾT

## 1. Mục đích tài liệu

File này mô tả chi tiết luồng đăng nhập của hệ thống `Sân Phủi`, bám theo code hiện tại ở cả frontend và backend.

Tài liệu tập trung vào:

- luồng đăng nhập bằng email và mật khẩu
- cách backend kiểm tra tài khoản
- cách tạo JWT access token
- cách frontend lưu token và dùng token cho các request sau
- luồng lấy thông tin người dùng hiện tại sau đăng nhập

---

## 2. Thành phần tham gia

### 2.1. Frontend

- `frontend/src/app/login/page.tsx`
- `frontend/src/lib/api-client.ts`
- `frontend/src/lib/client-auth.ts`
- `frontend/src/components/site-shell.tsx`

### 2.2. Backend

- `backend/src/modules/auth/auth.routes.js`
- `backend/src/modules/auth/auth.controller.js`
- `backend/src/modules/auth/auth.service.js`
- `backend/src/modules/auth/auth.repository.js`
- `backend/src/core/middleware/auth-guard.js`
- `backend/src/core/auth/jwt.js`
- `backend/src/core/http/http-response.js`

### 2.3. Cơ sở dữ liệu

- bảng `users`

---

## 3. Luồng tổng quát

```mermaid
sequenceDiagram
    participant U as Người dùng
    participant FE as Frontend Login Page
    participant API as Backend Auth API
    participant S as Auth Service
    participant DB as MySQL Users
    participant LS as localStorage

    U->>FE: Nhập email và mật khẩu
    FE->>API: POST /api/auth/login
    API->>S: authService.login()
    S->>DB: Tìm user theo email
    DB-->>S: Trả user
    S->>S: So sánh mật khẩu với bcrypt
    S->>S: Ký JWT access token
    S-->>API: accessToken + user public
    API-->>FE: JSON success
    FE->>LS: Lưu access token
    FE-->>U: Thông báo đăng nhập thành công
    FE->>FE: Chuyển trang /fields
```

---

## 4. Luồng chi tiết từng bước

## 4.1. Người dùng mở trang đăng nhập

Người dùng truy cập trang:

- `/login`

Trang này hiển thị:

- ô nhập email
- ô nhập mật khẩu
- nút `Đăng nhập`
- nút `Đăng nhập bằng Google`

Khi người dùng bấm submit, hàm `handleSubmit()` trong `login/page.tsx` sẽ chạy.

---

## 4.2. Frontend gửi request đăng nhập

Frontend gọi:

```http
POST /api/auth/login
Content-Type: application/json
```

Body gửi lên:

```json
{
  "email": "admin@sanphui.vn",
  "password": "Password123"
}
```

Trong code:

```ts
const data = await apiFetch<LoginResponse>("/auth/login", {
  method: "POST",
  body: JSON.stringify({ email, password })
});
```

Ở đây:

- `apiFetch()` tự ghép `API_BASE + path`
- nếu chưa có token thì request login không gắn `Authorization`
- request vẫn gửi `credentials: "include"` nhưng luồng hiện tại chủ yếu dùng Bearer token

---

## 4.3. Backend nhận request tại route auth

Route đăng nhập nằm ở:

- `POST /auth/login`

Router map tới:

- `authController.login`

Controller không xử lý logic nghiệp vụ trực tiếp.
Nó chỉ:

1. lấy dữ liệu từ `req.body`
2. gọi `authService.login(req.body ?? {})`
3. trả response chuẩn bằng `sendSuccess()`

Response thành công có format:

```json
{
  "success": true,
  "data": {
    "accessToken": "...jwt...",
    "user": {
      "id": 1,
      "fullName": "Admin",
      "email": "admin@sanphui.vn",
      "roleName": "admin"
    }
  }
}
```

---

## 4.4. Auth Service validate dữ liệu đầu vào

Trong `authService.login({ email, password })`, backend kiểm tra:

### Kiểm tra email

- email không được rỗng
- email phải đúng format

Nếu sai:

- ném lỗi `Email is invalid.`
- HTTP status `400`

### Kiểm tra mật khẩu

- password không được rỗng
- tối thiểu 8 ký tự

Nếu sai:

- ném lỗi `Password must be at least 8 characters.`
- HTTP status `400`

Lưu ý:

- đây là validate format đầu vào
- chưa phải bước xác thực tài khoản thật hay sai

---

## 4.5. Service tìm user trong database

Sau khi validate xong, service gọi:

- `authRepository.findUserByEmail(email)`

Repository sẽ đọc bảng `users` để tìm user theo email.

Nếu không tìm thấy user:

- backend trả lỗi `Invalid email or password.`
- HTTP status `401`

Điểm này rất quan trọng:

- hệ thống cố tình dùng thông báo chung
- không lộ ra là email sai hay password sai

---

## 4.6. Kiểm tra tài khoản có dùng password hay không

Nếu user tồn tại, backend kiểm tra `user.passwordHash`.

Nếu `passwordHash` rỗng:

- nghĩa là tài khoản này được tạo bằng OAuth, ví dụ Google
- backend trả lỗi:

```text
This account uses OAuth. Please sign in with Google.
```

Khi đó:

- người dùng không thể đăng nhập bằng mật khẩu thường
- phải dùng nút đăng nhập Google

---

## 4.7. So sánh mật khẩu bằng bcrypt

Nếu tài khoản có `passwordHash`, service dùng:

- `bcrypt.compare(password, user.passwordHash)`

để kiểm tra mật khẩu người dùng nhập vào có khớp với mật khẩu đã băm trong DB hay không.

Nếu không khớp:

- backend trả lỗi `Invalid email or password.`
- HTTP status `401`

Nếu khớp:

- user được xem là xác thực thành công

---

## 4.8. Tạo access token JWT

Khi xác thực thành công, backend gọi `createAuthPayload(user)`.

Hàm này sẽ:

1. gọi `signAccessToken(...)`
2. tạo payload user public

Payload JWT hiện tại gồm:

```json
{
  "sub": "1",
  "email": "admin@sanphui.vn",
  "roleName": "admin"
}
```

Trong đó:

- `sub`: id user dưới dạng string
- `email`: email đăng nhập
- `roleName`: quyền hiện tại của user

Token được ký bằng:

- `env.JWT_SECRET`

Thời gian hết hạn lấy từ:

- `env.JWT_EXPIRES_IN`

---

## 4.9. Backend trả response thành công

Sau khi có token, backend trả về:

```json
{
  "success": true,
  "data": {
    "accessToken": "jwt_token_here",
    "user": {
      "id": 1,
      "fullName": "Admin",
      "email": "admin@sanphui.vn",
      "roleName": "admin"
    }
  }
}
```

Frontend chỉ cần dùng:

- `data.accessToken`
- `data.user`

---

## 4.10. Frontend lưu token

Khi nhận response thành công, frontend gọi:

```ts
setAccessToken(data.accessToken);
```

Token được lưu trong:

- `localStorage`

Key hiện tại:

```text
sanphui_access_token
```

Điều này có nghĩa:

- sau khi reload trang, frontend vẫn đọc lại token được
- nhưng nếu token hết hạn thì backend sẽ từ chối request

---

## 4.11. Frontend chuyển trang sau đăng nhập

Sau khi lưu token, frontend:

1. hiện toast `Đăng nhập thành công!`
2. redirect sang:

```text
/fields
```

Đây là trang danh sách sân để người dùng tiếp tục thao tác đặt sân.

---

## 5. Luồng request sau đăng nhập

Sau khi login xong, các request tiếp theo đi qua `apiFetch()`.

Hàm này sẽ:

1. đọc token từ `localStorage`
2. nếu có token thì tự gắn:

```http
Authorization: Bearer <token>
```

Ví dụ:

```http
GET /api/auth/me
Authorization: Bearer eyJhbGci...
```

---

## 6. Luồng lấy thông tin user hiện tại qua `/auth/me`

Sau khi có token, frontend hoặc `SiteShell` có thể gọi:

```http
GET /api/auth/me
Authorization: Bearer <token>
```

Luồng xử lý:

### Bước 1: đi qua `authGuard`

Middleware `authGuard`:

1. đọc header `Authorization`
2. tách token Bearer
3. gọi `verifyAccessToken(token)`

Nếu:

- thiếu token
- sai format `Bearer ...`
- token giả
- token hết hạn

thì backend trả lỗi `401`.

### Bước 2: middleware gắn `req.auth`

Nếu token hợp lệ:

- payload JWT được gắn vào `req.auth`

Ví dụ:

```json
{
  "sub": "1",
  "email": "admin@sanphui.vn",
  "roleName": "admin"
}
```

### Bước 3: controller gọi `authService.getCurrentUser(req.auth)`

Service sẽ:

1. lấy `sub`
2. đổi sang `userId`
3. query lại DB bằng `findUserById(userId)`

Làm vậy để:

- luôn lấy dữ liệu user mới nhất từ DB
- không phụ thuộc hoàn toàn vào dữ liệu cũ nằm trong token

### Bước 4: backend trả user public

Response trả về:

```json
{
  "id": 1,
  "fullName": "Admin",
  "email": "admin@sanphui.vn",
  "roleName": "admin"
}
```

---

## 7. Vai trò của `SiteShell` sau đăng nhập

Component `SiteShell` dùng token để đồng bộ trạng thái đăng nhập trên toàn bộ giao diện.

Luồng hoạt động:

1. `SiteShell` chạy `getAccessToken()`
2. nếu có token thì gọi `/auth/me`
3. nếu lấy được user:
   - hiện tên user
   - hiện vai trò `Người dùng` hoặc `Quản trị`
   - hiện nút `Tài khoản` hoặc `Quản trị`
4. nếu lỗi:
   - xóa token
   - đưa trạng thái về chưa đăng nhập
   - hiện cảnh báo phiên đăng nhập hết hạn

Nhờ đó:

- header luôn biết user hiện tại là ai
- role admin và user được hiển thị đúng

---

## 8. Luồng đăng xuất

Khi người dùng bấm `Đăng xuất`:

1. frontend gọi `POST /api/auth/logout`
2. backend hiện chỉ trả message:
   - `Logged out.`
3. frontend xóa token khỏi `localStorage`
4. `SiteShell` cập nhật trạng thái `me = null`

Lưu ý:

- hiện tại hệ thống chưa dùng refresh token blacklist hay session server-side
- logout chủ yếu là thao tác xóa access token phía client

---

## 9. Các lỗi thường gặp trong luồng đăng nhập

### 9.1. Email sai format

Ví dụ:

```json
{
  "email": "abc",
  "password": "12345678"
}
```

Kết quả:

- `400`
- message: `Email is invalid.`

### 9.2. Mật khẩu ngắn hơn 8 ký tự

Kết quả:

- `400`
- message: `Password must be at least 8 characters.`

### 9.3. Email không tồn tại

Kết quả:

- `401`
- message: `Invalid email or password.`

### 9.4. Sai mật khẩu

Kết quả:

- `401`
- message: `Invalid email or password.`

### 9.5. Tài khoản tạo bằng Google nhưng login bằng password

Kết quả:

- `400`
- message: `This account uses OAuth. Please sign in with Google.`

### 9.6. Token hết hạn khi gọi `/auth/me`

Kết quả:

- `401`
- message: `Invalid or expired access token.`

Frontend sẽ:

- xóa token cũ
- coi như user đã đăng xuất

---

## 10. Ví dụ luồng thực tế

Ví dụ admin đăng nhập:

### Bước 1: nhập thông tin

```json
{
  "email": "admin@sanphui.vn",
  "password": "Password123"
}
```

### Bước 2: backend xác thực thành công

- tìm thấy user trong bảng `users`
- role là `admin`
- password hợp lệ
- tạo JWT

### Bước 3: frontend lưu token

```text
localStorage["sanphui_access_token"] = "<jwt>"
```

### Bước 4: frontend chuyển tới `/fields`

### Bước 5: `SiteShell` gọi `/auth/me`

- backend đọc token
- giải mã token
- query lại user
- trả dữ liệu admin

### Bước 6: giao diện cập nhật

- header hiển thị đúng tên người dùng
- hiện nút `Quản trị`

---

## 11. Ghi chú kỹ thuật quan trọng

### 11.1. Hệ thống hiện dùng access token phía client

Hiện tại:

- token được lưu ở `localStorage`
- chưa có refresh token xoay vòng
- chưa có session server-side

Ưu điểm:

- đơn giản
- dễ hiểu
- dễ demo đồ án

Hạn chế:

- nếu muốn production mạnh hơn, nên cân nhắc refresh token bằng cookie httpOnly

### 11.2. Backend luôn query lại user từ DB

Điểm tốt của cách làm hiện tại:

- token chỉ dùng để xác nhận danh tính ban đầu
- dữ liệu user public luôn lấy từ DB mới nhất

Ví dụ:

- admin đổi role user trong DB
- các request sau có thể phản ánh thay đổi này chính xác hơn

---

## 12. Tóm tắt ngắn gọn

Luồng đăng nhập hiện tại của hệ thống là:

1. User nhập email và password tại trang `/login`
2. Frontend gọi `POST /api/auth/login`
3. Backend validate input
4. Backend tìm user theo email trong DB
5. Backend dùng bcrypt so sánh password
6. Nếu đúng, backend ký JWT access token
7. Frontend lưu token vào `localStorage`
8. Frontend chuyển sang `/fields`
9. Các request sau tự gắn `Authorization: Bearer <token>`
10. `SiteShell` gọi `/auth/me` để đồng bộ lại người dùng hiện tại

---

## 13. Có thể mở rộng thêm

Nếu cần viết tiếp tài liệu, có thể tách thêm các file riêng cho:

- luồng đăng ký
- luồng Google OAuth
- luồng quên mật khẩu
- luồng đổi mật khẩu
- luồng `authGuard` và phân quyền admin
