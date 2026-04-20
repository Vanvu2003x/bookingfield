# LUỒNG SÂN CHI TIẾT

## 1. Mục đích tài liệu

File này mô tả chi tiết phần `sân` trong hệ thống `Sân Phủi`, bám theo code hiện tại ở frontend và backend.

Tài liệu tập trung vào:

- luồng lấy danh sách sân
- luồng xem khung giờ trống của một sân theo ngày
- cách hệ thống tính slot `available`, `booked`, `maintenance`
- luồng admin tạo, sửa, xóa sân
- các kiểm tra dữ liệu và lỗi thường gặp

---

## 2. Thành phần tham gia

### 2.1. Frontend

- `frontend/src/app/fields/page.tsx`
- `frontend/src/components/fields/field-card`
- `frontend/src/components/fields/booking-modal`
- `frontend/src/components/fields/field-filters`
- `frontend/src/lib/api-client.ts`
- `frontend/src/lib/client-auth.ts`

### 2.2. Backend

- `backend/src/modules/fields/fields.routes.js`
- `backend/src/modules/fields/fields.controller.js`
- `backend/src/modules/fields/fields.service.js`
- `backend/src/modules/fields/fields.repository.js`
- `backend/src/modules/fields/field-slots.service.js`
- `backend/src/core/middleware/auth-guard.js`
- `backend/src/core/middleware/require-role.js`
- `backend/src/core/utils/time-utils.js`

### 2.3. Cơ sở dữ liệu

- bảng `fields`
- bảng `schedules`

Lưu ý:

- dữ liệu sân nằm trực tiếp trong bảng `fields`
- dữ liệu slot trống không lưu sẵn trong DB
- slot được tính động từ `fields` + `booking` + `maintenance`

---

## 3. Chức năng chính của phần sân

Phần sân hiện tại có 3 nhóm chức năng:

1. Người dùng xem danh sách sân
2. Người dùng chọn ngày để xem khung giờ trống của sân
3. Admin quản lý dữ liệu sân

---

## 4. Các API liên quan

### 4.1. API công khai

- `GET /api/fields`
- `GET /api/fields/:fieldId/slots?date=YYYY-MM-DD`

### 4.2. API dành cho admin

- `POST /api/fields`
- `PUT /api/fields/:fieldId`
- `DELETE /api/fields/:fieldId`

Các API admin yêu cầu:

- có access token hợp lệ
- user có `roleName = admin`

---

## 5. Luồng tổng quát của phần sân

```mermaid
flowchart LR
    U["Người dùng"] --> FE["Trang /fields"]
    FE --> API1["GET /api/fields"]
    API1 --> DB1["Bảng fields"]

    FE --> API2["GET /api/fields/:fieldId/slots?date=..."]
    API2 --> F["fields"]
    API2 --> S["schedules booking"]
    API2 --> M["schedules maintenance"]

    A["Admin"] --> API3["POST / PUT / DELETE /api/fields"]
    API3 --> AUTH["authGuard + requireRole(admin)"]
    AUTH --> DB1
```

---

## 6. Luồng lấy danh sách sân

## 6.1. Frontend mở trang `/fields`

Khi người dùng mở trang:

- `/fields`

component `FieldsPage` sẽ chạy `useEffect()` để tải danh sách sân.

Frontend gọi:

```http
GET /api/fields
```

Không cần đăng nhập để xem danh sách sân.

---

## 6.2. Backend xử lý `GET /api/fields`

Route:

- `fieldsRouter.get("/", fieldsController.list)`

Controller:

- gọi `fieldsService.listFields()`

Service:

1. gọi `fieldsRepository.list()`
2. lấy toàn bộ record từ bảng `fields`
3. map sang public field object

Field object trả về hiện tại gồm:

```json
{
  "id": 1,
  "name": "Sân 7A - Trung Tâm",
  "description": "Mặt cỏ mới, hệ thống đèn LED đủ sáng cho khung giờ tối.",
  "address": "123 Nguyễn Văn Linh, Quận 7, TP.HCM",
  "pricePerHour": 450000,
  "imageUrl": "/images/pitch-01.jpg",
  "openTime": "06:00",
  "closeTime": "23:00",
  "slotMinutes": 90,
  "fieldType": "Sân 7"
}
```

---

## 6.3. Frontend hiển thị danh sách sân

Sau khi nhận dữ liệu:

- frontend lưu vào state `fields`
- áp dụng bộ lọc:
  - từ khóa
  - giá tối thiểu
  - giá tối đa
  - sắp xếp theo tên hoặc giá
- render từng sân bằng `FieldCard`

Các thông tin chính được hiển thị:

- tên sân
- địa chỉ
- mô tả
- giá theo giờ
- ảnh sân
- nút mở modal đặt sân

---

## 7. Luồng xem khung giờ trống

Đây là phần quan trọng nhất của module sân.

Slot không được lưu sẵn trong bảng riêng, mà được tính động dựa trên:

- giờ mở cửa và đóng cửa của sân
- độ dài mỗi ca `slotMinutes`
- booking đang active trong ngày đó
- lịch maintenance trong ngày đó

---

## 7.1. Người dùng bấm đặt sân

Khi người dùng bấm nút đặt sân trên một `FieldCard`:

### Trường hợp chưa đăng nhập

Frontend kiểm tra:

- `getAccessToken()`

Nếu không có token:

- mở modal
- hiện cảnh báo:
  - `Bạn cần đăng nhập để thực hiện đặt sân. Vui lòng đăng nhập và thử lại.`

### Trường hợp đã đăng nhập

Frontend:

1. set `selectedFieldId`
2. set ngày mặc định là hôm nay
3. mở `BookingModal`
4. gọi API slot

---

## 7.2. Frontend gọi API slot

Request:

```http
GET /api/fields/:fieldId/slots?date=YYYY-MM-DD
```

Ví dụ:

```http
GET /api/fields/1/slots?date=2026-04-16
```

---

## 7.3. Backend xử lý `GET /api/fields/:fieldId/slots`

Route:

- `fieldsRouter.get("/:fieldId/slots", fieldsController.slots)`

Controller:

- gọi `fieldSlotsService.listSlots(req.params.fieldId, req.query.date)`

Service này làm toàn bộ việc tính slot.

---

## 7.4. Các bước tính slot trong `fieldSlotsService`

### Bước 1: kiểm tra sân có tồn tại hay không

Service gọi:

- `fieldsService.getFieldOrThrow(fieldId)`

Nếu:

- `fieldId` không phải số nguyên dương
- không có record tương ứng trong bảng `fields`

thì trả lỗi:

- `400` hoặc `404`

### Bước 2: kiểm tra ngày hợp lệ

Service validate `date` theo format:

```text
YYYY-MM-DD
```

Nếu sai:

- trả lỗi `400`

### Bước 3: đọc cấu hình giờ hoạt động của sân

Từ object `field`, service lấy:

- `openTime`
- `closeTime`
- `slotMinutes`

Ví dụ:

- mở cửa `06:00`
- đóng cửa `23:00`
- mỗi ca `90 phút`

### Bước 4: đọc booking và maintenance trong ngày đó

Service chạy song song:

- `bookingsRepository.listByFieldDate(field.id, bookingDate)`
- `maintenancesRepository.listByFieldDate(field.id, bookingDate)`

### Bước 5: sinh từng slot

Service duyệt từ giờ mở cửa tới giờ đóng cửa theo bước `slotMinutes`.

Ví dụ:

- `06:00 - 07:30`
- `07:30 - 09:00`
- `09:00 - 10:30`

### Bước 6: gán trạng thái cho slot

Mỗi slot được kiểm tra theo thứ tự:

1. nếu trùng maintenance thì `maintenance`
2. nếu không trùng maintenance nhưng trùng booking active thì `booked`
3. nếu không trùng gì thì `available`

---

## 7.5. Cách kiểm tra slot có trùng maintenance không

Hệ thống có 2 kiểu maintenance:

- `day`
- `time_range`

### Nếu maintenance là `day`

- toàn bộ slot trong ngày đều bị khóa

### Nếu maintenance là `time_range`

- chỉ khóa các slot bị overlap với khoảng giờ maintenance

Ví dụ:

- maintenance từ `18:00` đến `19:30`
- slot `16:30 - 18:00` không bị khóa
- slot `18:00 - 19:30` bị khóa
- slot `19:30 - 21:00` không bị khóa

---

## 7.6. Cách kiểm tra slot có bị booking chiếm không

Hệ thống không coi mọi booking đều chặn slot.

Service gọi:

- `getRuntimeBookingStatus(booking)`

Sau đó chỉ những booking có status nằm trong `ACTIVE_BLOCKING_STATUSES` mới làm slot thành `booked`.

Ý nghĩa:

- booking còn hiệu lực thì chặn slot
- booking đã hủy hoặc không còn chặn thì không ảnh hưởng

---

## 7.7. Response trả về cho frontend

Backend trả object có dạng:

```json
{
  "fieldId": 1,
  "bookingDate": "2026-04-16",
  "slots": [
    {
      "startTime": "06:00",
      "endTime": "07:30",
      "status": "available"
    },
    {
      "startTime": "07:30",
      "endTime": "09:00",
      "status": "booked"
    },
    {
      "startTime": "18:00",
      "endTime": "19:30",
      "status": "maintenance"
    }
  ]
}
```

Frontend hiển thị:

- `Trống`
- `Đã đặt`
- `Bảo trì`

---

## 7.8. Frontend xử lý khi user bấm vào slot

Trong modal đặt sân:

- nếu slot là `booked` hoặc `maintenance`
  - không cho tiếp tục
  - hiện cảnh báo

- nếu slot là `available`
  - mở bước xác nhận đặt sân
  - sau đó gọi API booking

Tức là:

- phần sân chỉ chịu trách nhiệm hiển thị slot và chọn slot
- việc tạo booking thật nằm ở module booking

---

## 8. Luồng admin tạo sân mới

## 8.1. Điều kiện truy cập

API tạo sân:

```http
POST /api/fields
```

Route được bảo vệ bởi:

- `authGuard`
- `requireRole("admin")`

Nghĩa là:

1. phải có Bearer token hợp lệ
2. token phải chứa `roleName = admin`

Nếu không:

- thiếu token: `401`
- không phải admin: `403`

---

## 8.2. Dữ liệu đầu vào khi tạo sân

Payload tạo sân gồm:

```json
{
  "name": "Sân 7C - Riverside",
  "description": "Mặt sân đẹp, thoáng, phù hợp đá buổi tối.",
  "address": "12 Đường số 5, Quận 7, TP.HCM",
  "pricePerHour": 430000,
  "imageUrl": "/images/pitch-03.jpg",
  "openTime": "06:00",
  "closeTime": "22:30",
  "slotMinutes": 90
}
```

---

## 8.3. Backend validate khi tạo hoặc sửa sân

`fieldsService.validateFieldInput()` kiểm tra:

- `name` ít nhất 2 ký tự
- `description` ít nhất 10 ký tự
- `address` ít nhất 5 ký tự
- `pricePerHour` phải lớn hơn 0
- `slotMinutes` phải là số nguyên dương
- `openTime < closeTime`
- khoảng thời gian hoạt động phải đủ dài để tạo ít nhất 1 ca

Nếu sai:

- trả `400`
- kèm thông báo tiếng Việt

Ví dụ:

- `Tên sân phải có ít nhất 2 ký tự.`
- `Giá thuê theo giờ phải lớn hơn 0.`
- `Giờ mở cửa phải sớm hơn giờ đóng cửa.`

---

## 8.4. Repository lưu sân vào DB

Sau khi validate xong:

- `fieldsRepository.create(input)` sẽ insert vào bảng `fields`

Repository chuẩn hóa thêm:

- trim chuỗi
- `pricePerHour` chuyển sang string khi lưu kiểu decimal
- nếu thiếu `imageUrl` thì dùng ảnh mặc định
- `fieldType` mặc định là `Sân 7`

Sau đó repository query lại bản ghi vừa tạo và trả về cho service.

---

## 9. Luồng admin sửa sân

API:

```http
PUT /api/fields/:fieldId
```

Các bước:

1. `authGuard`
2. `requireRole("admin")`
3. parse `fieldId`
4. validate payload giống như khi tạo mới
5. update record trong bảng `fields`
6. query lại và trả object mới

Nếu không tìm thấy sân:

- trả `404`
- message: `Không tìm thấy sân cần cập nhật.`

---

## 10. Luồng admin xóa sân

API:

```http
DELETE /api/fields/:fieldId
```

Các bước:

1. `authGuard`
2. `requireRole("admin")`
3. parse `fieldId`
4. kiểm tra sân có tồn tại không
5. nếu có thì xóa
6. trả message thành công

Response:

```json
{
  "message": "Xóa sân thành công."
}
```

Nếu không tìm thấy sân:

- trả `404`

---

## 11. Dữ liệu mặc định của phần sân

Khi backend khởi động, `fieldsRepository` có `ensureDefaultFields()`.

Nếu bảng `fields` đang rỗng:

- hệ thống tự insert 2 sân mẫu mặc định

Mục đích:

- giúp project chạy lên có dữ liệu ngay
- tiện demo và test

Điều này cũng giải thích vì sao DB mới tạo xong vẫn có sẵn một vài sân mẫu.

---

## 12. Ví dụ luồng thực tế: user xem slot trống

### Bước 1: user mở `/fields`

Frontend gọi:

```http
GET /api/fields
```

### Bước 2: frontend render danh sách sân

User nhìn thấy:

- tên sân
- địa chỉ
- giá
- nút đặt sân

### Bước 3: user bấm đặt sân ở sân số 1

Frontend mở modal và gọi:

```http
GET /api/fields/1/slots?date=2026-04-16
```

### Bước 4: backend tính slot

Backend:

- đọc giờ hoạt động của sân
- lấy booking trong ngày
- lấy maintenance trong ngày
- sinh danh sách slot
- gán status cho từng slot

### Bước 5: frontend hiển thị slot

Ví dụ:

- `06:00 - 07:30`: Trống
- `07:30 - 09:00`: Đã đặt
- `18:00 - 19:30`: Bảo trì

### Bước 6: user chọn slot trống

Frontend cho đi tiếp sang bước xác nhận booking.

---

## 13. Các lỗi thường gặp trong phần sân

### 13.1. `fieldId` không hợp lệ

Ví dụ:

```http
GET /api/fields/abc/slots?date=2026-04-16
```

Kết quả:

- `400`
- message: `Mã sân không hợp lệ.`

### 13.2. Không tìm thấy sân

Ví dụ:

```http
GET /api/fields/999/slots?date=2026-04-16
```

Kết quả:

- `404`
- message: `Không tìm thấy sân.`

### 13.3. Ngày sai format

Ví dụ:

```http
GET /api/fields/1/slots?date=16-04-2026
```

Kết quả:

- `400`
- message ngày không hợp lệ

### 13.4. Admin tạo sân với giờ đóng sớm hơn giờ mở

Ví dụ:

- `openTime = 22:00`
- `closeTime = 06:00`

Kết quả:

- `400`
- message: `Giờ mở cửa phải sớm hơn giờ đóng cửa.`

### 13.5. User thường gọi API tạo sân

Ví dụ:

```http
POST /api/fields
Authorization: Bearer <token user thường>
```

Kết quả:

- `403`
- message: `Forbidden.`

---

## 14. Ghi chú kỹ thuật quan trọng

### 14.1. Slot được tính động, không lưu sẵn

Ưu điểm:

- ít dư thừa dữ liệu
- thay đổi booking hoặc maintenance là slot cập nhật ngay

Hạn chế:

- mỗi lần xem slot phải tính lại từ dữ liệu hiện tại

### 14.2. Maintenance ưu tiên cao hơn booking khi hiển thị slot

Nếu một slot vừa có booking vừa trùng maintenance:

- hệ thống đang ưu tiên hiển thị `maintenance`

Điều này hợp lý vì:

- maintenance là trạng thái khóa sân từ phía admin

### 14.3. Phần sân và phần booking tách trách nhiệm rõ

Phần sân:

- hiển thị sân
- tính slot
- chọn slot

Phần booking:

- tạo booking thật
- kiểm tra trùng lần cuối
- tính giá
- tính risk score

---

## 15. Tóm tắt ngắn gọn

Luồng phần sân hiện tại là:

1. Frontend gọi `GET /api/fields` để lấy danh sách sân
2. Người dùng chọn sân và ngày
3. Frontend gọi `GET /api/fields/:fieldId/slots`
4. Backend đọc cấu hình sân từ bảng `fields`
5. Backend đọc booking và maintenance từ `schedules`
6. Backend sinh danh sách slot và gán trạng thái
7. Frontend hiển thị slot cho user chọn
8. Nếu là admin, có thể tạo, sửa, xóa sân qua `POST`, `PUT`, `DELETE /api/fields`

---

## 16. Có thể viết tiếp

Nếu cần, có thể tách tiếp các file chi tiết riêng cho:

- luồng đặt booking từ modal sân
- luồng maintenance ảnh hưởng tới slot
- luồng admin quản lý sân
- luồng upload ảnh sân
