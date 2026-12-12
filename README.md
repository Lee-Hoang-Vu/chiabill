# 💰 ChiaBill

Web chia tiền bill nhóm: tạo bill nhiều người/nhiều món, chia đều ship & giảm giá chính xác từng đồng, QR thanh toán, xuất ảnh bill gửi nhóm chat, lịch sử, thống kê, phân quyền admin/user.

**Công nghệ:** Node.js 20+ · Express · PostgreSQL · JWT (cookie httpOnly) · bcrypt · Helmet (CSP) · giao diện thuần HTML/CSS/JS (không cần build).

## Công thức chia
`Phải trả = Tiền món + Ship/đầu người − Giảm giá/đầu người` (số nguyên đồng, phần dư 1đ rải cho những người đầu danh sách → tổng luôn khớp tuyệt đối, không ai/chủ bill bị lỗ).

## Chạy local
```bash
npm install
cp .env.example .env      # sửa DATABASE_URL, JWT_SECRET, ADMIN_PASS
npm run dev               # http://localhost:3000
```
Bảng tự tạo khi chạy lần đầu. Tài khoản admin tạo từ `ADMIN_USER` / `ADMIN_PASS`. Người khác tự Đăng ký (role user).

## Tài khoản & email
- **Đăng ký:** tên đăng nhập duy nhất, **bắt buộc email** (duy nhất), mật khẩu 6–18 ký tự.
- **Đăng nhập:** có "Ghi nhớ đăng nhập" (cookie 30 ngày; không tick thì hết khi đóng trình duyệt).
- **Quên mật khẩu:** nhập tên đăng nhập/email → nhận mã 6 ký tự qua email (hiệu lực 15 phút, nhập sai tối đa 5 lần, gửi lại tối thiểu 60 giây) → nhập đúng thì bắt đặt mật khẩu mới.
- **Hồ sơ:** đổi email xác thực (cần nhập mật khẩu hiện tại) và đổi mật khẩu (mật khẩu cũ + mới). Đổi mật khẩu xong mọi phiên đăng nhập cũ bị đăng xuất và quay về trang đăng nhập.
- **Gửi email:** cấu hình SMTP trong `.env` (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`). Ví dụ Gmail: bật xác minh 2 bước → tạo *App Password* → dùng làm `SMTP_PASS`. Chưa cấu hình SMTP thì mã chỉ in ra console server (chỉ để dev).
- Tài khoản tạo từ phiên bản trước chưa có email: đăng nhập, vào tab 👤 Hồ sơ để thêm email.

## Quét bill bằng AI (Gemini)
- Tab **📷 Quét bill**: chọn số người → tải 1–4 ảnh bill (GrabFood/ShopeeFood...) → tải QR → **Đọc bill** → kiểm tra & gán món cho người → lưu → xuất ảnh bill.
- Mỗi lần bấm "Đọc bill" là **1 lượt** (gửi tối đa 4 ảnh vẫn tính 1 lượt). Mặc định **5 lượt/ngày/tài khoản** (đổi bằng `SCAN_DAILY_LIMIT`), tính theo giờ Việt Nam, admin không giới hạn. Lần quét lỗi không bị trừ lượt.
- Server tự kiểm tra `tổng món + phí − giảm = tổng cộng` trên ảnh và báo lệch.
- Ảnh gốc **không được lưu**, chỉ gửi tới Gemini để đọc. Nên che địa chỉ/số điện thoại khi chụp.
- Cấu hình: `GEMINI_API_KEY` (lấy ở Google AI Studio), `GEMINI_MODEL` (mặc định `gemini-3.8-flash`; nếu log báo lỗi 404 thì đổi sang tên model hiện hành trong AI Studio).

## Phân quyền
- **User:** chỉ thấy/sửa/xoá/hoàn tất bill của mình.
- **Admin:** tab 🛡️ Admin xem mọi bill của mọi người (có thể tick thanh toán, không sửa/xoá bill người khác).
- **Hoàn tất bill:** khoá vĩnh viễn (không sửa/xoá/đổi thanh toán), server kiểm tra lại.

## Deploy miễn phí (Render + Neon)
1. Neon: tạo project → copy connection string (`...?sslmode=require`).
2. Render: New → Web Service → chọn repo. Build: `npm install`, Start: `npm start`.
3. Environment: `DATABASE_URL`, `JWT_SECRET` (chuỗi ngẫu nhiên ≥ 32 ký tự), `ADMIN_USER`, `ADMIN_PASS`, `ADMIN_EMAIL`, `NODE_ENV=production`, và các biến `SMTP_*` + `MAIL_FROM` để gửi email quên mật khẩu.
4. Health check path: `/healthz`.

## Bảo mật đã có
bcrypt (cost 11) · JWT 7 ngày trong cookie httpOnly/SameSite=Lax/Secure(prod) · header chống CSRF · rate limit đăng nhập/đăng ký · CSP + Helmet · validate toàn bộ dữ liệu ở server · truy vấn tham số hoá · giới hạn kích thước ảnh QR.

## API chính
`POST /api/register|login|logout` · `POST /api/forgot`, `/api/forgot/verify`, `/api/forgot/reset` · `GET /api/me` · `PUT /api/me/email|password` · `PUT /api/me/qr` · `GET /api/bills[?scope=all]` · `GET|PUT|DELETE /api/bills/:id` · `PUT /api/bills/:id/paid` · `POST /api/bills/:id/close` · `GET /api/people` · `GET /api/scan/quota` · `POST /api/scan`

## Backlog (chưa làm)
Link chia sẻ chỉ-xem · VietQR tự sinh theo số tiền · xuất Excel/PDF · cho admin sửa/mở khoá bill.
