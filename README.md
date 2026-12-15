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
- **Gửi email:** ChiaBill gọi Google Apps Script Web App qua HTTPS; Apps Script dùng `MailApp.sendEmail()` để gửi mail bằng tài khoản Google đã triển khai script. Cấu hình `MAIL_WEBHOOK_URL` và `MAIL_WEBHOOK_SECRET`. Không dùng SMTP nên tránh lỗi Render chặn kết nối SMTP outbound.

- Tài khoản tạo từ phiên bản trước chưa có email: đăng nhập, vào tab 👤 Hồ sơ để thêm email.

### Thiết lập Google Apps Script gửi email
1. Đăng nhập tài khoản Google sẽ dùng để gửi email, mở [Google Apps Script](https://script.google.com/) và tạo project mới.
2. Sao chép nội dung file `google-apps-script/Code.gs` trong repository vào trình soạn thảo Apps Script.
3. Mở **Project Settings → Script Properties → Add script property**:
   - Property: `HOOK_SECRET`
   - Value: tạo chuỗi bí mật ngẫu nhiên dài tối thiểu 32 ký tự. Dùng đúng chuỗi này làm `MAIL_WEBHOOK_SECRET` trong Render/local.
4. Chọn **Deploy → New deployment → Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Deploy và chấp thuận quyền gửi email khi Google yêu cầu.
5. Sao chép Web app URL có đuôi `/exec`, đặt làm `MAIL_WEBHOOK_URL` trong Render → Environment. Đặt thêm `MAIL_WEBHOOK_SECRET` bằng đúng giá trị `HOOK_SECRET`.
6. Redeploy service trên Render. Để chạy local cũng gửi email thật, thêm hai biến trên vào file `.env`.
7. Kiểm tra bằng chức năng **Quên mật khẩu**. Xem log Render nếu gửi thất bại; log sẽ ghi nguyên nhân từ Apps Script.

**Lưu ý:** Web App phải được deploy với quyền truy cập **Anyone** vì Render không đăng nhập tài khoản Google. Endpoint được bảo vệ bằng `HOOK_SECRET`; không chia sẻ URL/secret công khai. Email gửi đi chịu hạn mức gửi mail của Google Apps Script.

## Quét bill bằng AI (Gemini)
- Tab **📷 Quét bill**: chọn số người → tải 1–4 ảnh bill (GrabFood/ShopeeFood...) → tải QR → **Đọc bill** → kiểm tra & gán món cho người → lưu → xuất ảnh bill.
- Mỗi lần bấm "Đọc bill" là **1 lượt** (gửi tối đa 4 ảnh vẫn tính 1 lượt). Mặc định **5 lượt/ngày/tài khoản** (đổi bằng `SCAN_DAILY_LIMIT`), tính theo giờ Việt Nam, admin không giới hạn. Lần quét lỗi không bị trừ lượt.
- Server tự kiểm tra `tổng món + phí − giảm = tổng cộng` trên ảnh và báo lệch.
- Ảnh gốc **không được lưu**, chỉ gửi tới Gemini để đọc. Nên che địa chỉ/số điện thoại khi chụp.
- Cấu hình: `GEMINI_API_KEY` (lấy ở Google AI Studio), `GEMINI_MODEL` (mặc định `gemini-3.5-flash-lite`; nếu log báo lỗi 404 thì đổi sang tên model hiện hành trong AI Studio).

## Phân quyền
- **User:** chỉ thấy/sửa/xoá/hoàn tất bill của mình.
- **Admin:** tab 🛡️ Admin xem mọi bill của mọi người (có thể tick thanh toán, không sửa/xoá bill người khác).
- **Hoàn tất bill:** khoá vĩnh viễn (không sửa/xoá/đổi thanh toán), server kiểm tra lại.

## Deploy miễn phí (Render + Neon)
1. Neon: tạo project → copy connection string (`...?sslmode=require`).
2. Render: New → Web Service → chọn repo. Build: `npm install`, Start: `npm start`.
3. Environment: `DATABASE_URL`, `JWT_SECRET` (chuỗi ngẫu nhiên ≥ 32 ký tự), `ADMIN_USER`, `ADMIN_PASS`, `ADMIN_EMAIL`, `NODE_ENV=production`, `MAIL_WEBHOOK_URL` và `MAIL_WEBHOOK_SECRET` để gửi email qua Google Apps Script.
4. Health check path: `/healthz`.

## Bảo mật đã có
bcrypt (cost 11) · JWT 7 ngày trong cookie httpOnly/SameSite=Lax/Secure(prod) · header chống CSRF · rate limit đăng nhập/đăng ký · CSP + Helmet · validate toàn bộ dữ liệu ở server · truy vấn tham số hoá · giới hạn kích thước ảnh QR.

## API chính
`POST /api/register|login|logout` · `POST /api/forgot`, `/api/forgot/verify`, `/api/forgot/reset` · `GET /api/me` · `PUT /api/me/email|password` · `PUT /api/me/qr` · `GET /api/bills[?scope=all]` · `GET|PUT|DELETE /api/bills/:id` · `PUT /api/bills/:id/paid` · `POST /api/bills/:id/close` · `GET /api/people` · `GET /api/scan/quota` · `POST /api/scan`

## Backlog (chưa làm)
Link chia sẻ chỉ-xem · VietQR tự sinh theo số tiền · xuất Excel/PDF · cho admin sửa/mở khoá bill.
