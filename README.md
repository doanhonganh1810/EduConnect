# EduConnect — Sổ liên lạc điện tử

EduConnect là ứng dụng quản lý giáo dục dạng monorepo, kết nối nhà trường, giáo viên, phụ huynh và học sinh. Giao diện React/TypeScript dùng API Express/TypeScript; dữ liệu lưu trong PostgreSQL.

## Chạy ứng dụng

Yêu cầu: Node.js 20+, pnpm 9+ và Docker Desktop.

1. Tạo cấu hình môi trường: `Copy-Item .env.example .env` (PowerShell) hoặc `cp .env.example .env`.
2. Khởi động PostgreSQL: `docker compose up -d db`.
3. Cài dependency: `pnpm install`.
4. Tạo bảng và dữ liệu demo: `pnpm db:init`.
5. Chạy API và giao diện: `pnpm dev`.

Giao diện: <http://localhost:5173> · API: <http://localhost:4000/api> · Kiểm tra API: <http://localhost:4000/api/health>.

## Đẩy mã nguồn lên GitHub

Sau khi tạo repository trống trên GitHub, gắn địa chỉ repository và đẩy nhánh `main`:

```powershell
git remote add origin https://github.com/<tai-khoan>/<ten-repository>.git
git push -u origin main
```

GitHub Actions sẽ tự cài dependency và build hai ứng dụng trên mỗi lần push hoặc mở pull request vào `main`. Workflow chỉ kiểm tra build; để chạy toàn bộ ứng dụng cần PostgreSQL và cấu hình môi trường như phần trên.

## Đưa website lên Internet bằng GitHub và Render

GitHub lưu mã nguồn; ứng dụng cần một dịch vụ hosting để chạy API và PostgreSQL. Repo đã có `render.yaml` để Render tạo một dịch vụ chạy cả giao diện và API, cùng PostgreSQL:

1. Đăng nhập Render và kết nối tài khoản GitHub có quyền đọc repo `doanhonganh1810/EduConnect`.
2. Trong Render chọn **New → Blueprint**, chọn repo EduConnect và áp dụng Blueprint.
3. Chờ dịch vụ và database deploy xong. Render sẽ cung cấp URL website; các lần push lên `main` sẽ tự deploy lại.

Blueprint đặt dịch vụ và database ở Singapore. Cấu hình Free phù hợp để trình diễn: dịch vụ có thể mất khoảng một phút để khởi động lại sau 15 phút không hoạt động, còn PostgreSQL Free hết hạn sau 30 ngày. Dữ liệu seed dùng tài khoản demo với mật khẩu chung `EduConnect@123`; không nhập dữ liệu học sinh thật hoặc dùng cấu hình Free cho trường học thực tế.

Để đóng cơ sở dữ liệu: `docker compose down`. Dữ liệu PostgreSQL được giữ trong volume `educonnect_pg`. Lệnh `docker compose down -v` sẽ xóa dữ liệu demo và các dữ liệu đã nhập.

## Tài khoản demo

Mật khẩu chung: `EduConnect@123`.

| Vai trò | Tài khoản |
| --- | --- |
| Quản trị viên | `admin@educonnect.vn` |
| Giáo viên | `giaovien1@educonnect.vn` – `giaovien5@educonnect.vn` |
| Phụ huynh | `phuhuynh1@educonnect.vn` – `phuhuynh10@educonnect.vn` |
| Học sinh | `hocsinh01@educonnect.vn` – `hocsinh15@educonnect.vn` |

Trang đăng nhập có nút điền nhanh từng vai trò. Dữ liệu mẫu gồm 3 lớp, 5 môn, 15 học sinh, điểm, chuyên cần, thông báo, tin nhắn, đơn xin nghỉ, thời khóa biểu và lịch kiểm tra.

## Kiến trúc

```text
apps/
  web/                  React, TypeScript, Vite, Recharts, Lucide
  api/
    src/index.ts         REST API, xác thực, phân quyền và kiểm tra đầu vào
    src/auth.ts          JWT và middleware RBAC
    src/db/schema.sql    Cấu trúc PostgreSQL và quan hệ khóa ngoại
    src/db/seed.ts       Khởi tạo dữ liệu demo có thể chạy lặp an toàn
```

Các nhóm API chính: `/auth`, `/dashboard`, `/students`, `/classes`, `/teachers`, `/subjects`, `/scores`, `/attendance`, `/notifications`, `/messages`, `/leaves`, `/timetable`, `/exams`, `/reports`, `/profile`, `/admin/users` và `/admin/settings`. API trả lỗi tiếng Việt, kiểm tra payload bằng Zod và ghi nhật ký các thao tác quan trọng.

### Phân quyền và riêng tư

- JWT hết hạn sau 8 giờ; mật khẩu được băm bằng bcrypt.
- Admin quản lý tài khoản, khóa/mở khóa, thông tin trường và hồ sơ học sinh.
- Giáo viên chỉ xem lớp được phân công; điểm danh, điểm số, thông báo và phê duyệt nghỉ học được kiểm tra theo phạm vi lớp.
- Phụ huynh chỉ xem các học sinh có quan hệ trong `parent_student`, gửi đơn nghỉ và nhắn với giáo viên liên quan.
- Học sinh chỉ xem dữ liệu gắn với tài khoản của mình.
- Xóa học sinh được thực hiện bằng lưu trữ hồ sơ để giữ lịch sử học tập.

## Cấu hình

`DATABASE_URL`, `JWT_SECRET`, `API_PORT`, `WEB_ORIGIN`, `SMTP_URL` và `SMTP_FROM` nằm trong `.env`. Hãy thay `JWT_SECRET` trước khi triển khai ở môi trường thật. Cấu hình SMTP để gửi email đặt lại mật khẩu; khi chạy ở môi trường development mà chưa cấu hình SMTP, API trả token reset để kiểm thử luồng này. Frontend có thể trỏ API sang nơi khác bằng `VITE_API_URL`.

Khởi tạo lại schema demo chỉ cần chạy `pnpm db:init`; seed sẽ không ghi đè dữ liệu khi bảng người dùng đã có tài khoản.

## Ghi chú triển khai

Đây là nền tảng chạy được cho luồng quản lý học sinh, lớp, điểm, chuyên cần, thông báo, trò chuyện, đơn xin nghỉ, thời khóa biểu, báo cáo và RBAC. Để triển khai cho trường học thực tế, cần cấu hình bí mật và HTTPS riêng, sao lưu PostgreSQL, SMTP cho khôi phục mật khẩu, kho lưu trữ có quyền truy cập cho tệp đính kèm, cùng quy trình đồng bộ/duyệt dữ liệu theo chính sách của nhà trường. Xuất báo cáo hiện ở định dạng CSV, mở được bằng Excel.
