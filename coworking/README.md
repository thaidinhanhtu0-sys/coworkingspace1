# 🏢 CoWork Vietnam - Hệ thống đặt phòng Coworking Space

## 📁 Cấu trúc thư mục
```
coworking/
├── backend/
│   ├── server.js          # Server Express chính
│   ├── db.js              # Hàm đọc/ghi database JSON dùng chung
│   ├── package.json       # Dependencies
│   ├── data/
│   │   └── db.json        # Database JSON (dữ liệu mẫu)
│   └── routes/
│       ├── spaces.js      # API quản lý không gian
│       ├── bookings.js    # API đặt phòng
│       └── auth.js        # API đăng nhập/đăng ký
└── frontend/
    ├── index.html         # Trang chủ (User)
    ├── my-bookings.html   # Lịch đặt phòng (User)
    ├── admin.html         # Trang quản trị (Admin)
    ├── css/
    │   └── style.css      # Toàn bộ CSS
    └── js/
        ├── utils.js       # Hàm tiện ích
        ├── api.js         # Gọi API backend
        └── app.js         # Logic chính frontend

## 🚀 Hướng dẫn chạy

### Bước 1: Cài Node.js
Tải tại: https://nodejs.org (chọn LTS)

### Bước 2: Cài dependencies
cd coworking/backend
npm install

### Bước 3: Chạy server
npm start
# Hoặc dùng hot-reload:
npm run dev

### Bước 4: Mở trình duyệt
http://localhost:3000

## 🔑 Tài khoản demo
- **Admin:** admin@cowork.vn / admin123
- **User:** Tự đăng ký qua form

## 🌐 API Endpoints
| Method | Endpoint                    | Mô tả                   |
|--------|-----------------------------|-------------------------|
| GET    | /api/spaces                 | Lấy tất cả không gian   |
| GET    | /api/spaces?location=Quận1  | Lọc theo địa điểm       |
| GET    | /api/spaces/:id             | Chi tiết một không gian |
| POST   | /api/spaces                 | Thêm không gian (Admin) |
| PUT    | /api/spaces/:id             | Sửa không gian (Admin)  |
| DELETE | /api/spaces/:id             | Xóa không gian (Admin)  |
| GET    | /api/bookings               | Tất cả booking (Admin)  |
| GET    | /api/bookings?email=...     | Booking theo email      |
| POST   | /api/bookings               | Tạo booking mới         |
| PUT    | /api/bookings/:id/cancel    | Hủy booking             |
| DELETE | /api/bookings/:id           | Xóa booking (Admin)     |
| POST   | /api/auth/login             | Đăng nhập               |
| POST   | /api/auth/register          | Đăng ký                 |
| GET    | /api/users                  | Lấy tất cả users (Admin)|
| PUT    | /api/users/:id              | Cập nhật user (Admin)   |
| DELETE | /api/users/:id              | Xóa user (Admin)        |

## ✨ Tính năng
- ✅ Trang chủ hiển thị danh sách không gian
- ✅ Tìm kiếm & lọc theo địa điểm, giá, sức chứa
- ✅ Đặt phòng 3 bước (giờ → thông tin → xác nhận)
- ✅ Đăng nhập / Đăng ký
- ✅ Trang "Lịch đặt của tôi" với lịch sử
- ✅ Hủy đặt phòng
- ✅ Trang Admin: Dashboard thống kê
- ✅ Admin: CRUD không gian làm việc
- ✅ Admin: Quản lý tất cả booking
- ✅ Admin: Quản lý tài khoản khách hàng
- ✅ Responsive mobile + desktop
- ✅ Toast notifications
- ✅ Ngôn ngữ: Tiếng Việt
