# Cấu hình đăng nhập

## Email và mật khẩu

Trên Docker dev, mở [trang đăng ký](http://localhost:3000/register) để tạo tài khoản, rồi dùng cùng email và mật khẩu tại [trang đăng nhập](http://localhost:3000/login). Spring Boot lưu hồ sơ và mật khẩu đã băm trong MySQL.

## Google trên Docker dev

1. Trong **Google Auth Platform**, hoàn thành **Branding** và **Audience** của dự án. Mở **Clients**, chọn **Create client**, rồi chọn loại **Web application**.
2. Trong **Authorized redirect URIs**, thêm chính xác `http://localhost:3000/api/auth/callback/google`. Dùng `localhost` khi mở frontend để khớp địa chỉ callback đã đăng ký. [Hướng dẫn Google OAuth](https://developers.google.com/identity/protocols/oauth2/web-server)
3. Điền hai giá trị từ OAuth client vào `learning-chinese-backend/.env`. Đặt `APP_ORIGIN=http://localhost:3000` cho Docker dev.

```dotenv
GOOGLE_CLIENT_ID=<Google OAuth client ID>
GOOGLE_CLIENT_SECRET=<Google OAuth client secret>
```

## Facebook và Apple với tên miền HTTPS

Dùng địa chỉ HTTPS của **frontend**, ví dụ `https://dev.example.com`. Đặt `APP_ORIGIN` bằng địa chỉ đó trong file env và trong override đang áp dụng nếu override có đặt biến này. Spring dùng địa chỉ đó để tạo URL callback và đưa trình duyệt trở về ứng dụng. Khi kết nối tên miền HTTPS tới Next.js dev, thêm chính xác hostname của tên miền vào `allowedDevOrigins` nếu cần để Next.js cho phép tài nguyên dev. [Next.js allowedDevOrigins](https://nextjs.org/docs/app/api-reference/config/next-config-js/allowedDevOrigins)

| Nhà cung cấp | Thiết lập | Biến trong backend `.env` |
| --- | --- | --- |
| Facebook | Bật **Facebook Login** trong Meta App Dashboard. Thêm `https://dev.example.com/api/auth/callback/facebook` vào **Valid OAuth Redirect URIs**. Khi app ở chế độ Development, dùng tài khoản được cấp vai trò thử nghiệm trong app. [Hướng dẫn Meta](https://developers.facebook.com/documentation/facebook-login/guides/advanced/manual-flow) | `FACEBOOK_CLIENT_ID` là App ID. `FACEBOOK_CLIENT_SECRET` là App Secret. |
| Apple | Tạo **Services ID** liên kết với App ID đã bật Sign in with Apple. Đăng ký tên miền và Return URL `https://dev.example.com/api/auth/callback/apple`. Đặt `SESSION_COOKIE_SECURE=true` và `SESSION_COOKIE_SAME_SITE=none` để cookie phiên đi theo callback `form_post`. [Hướng dẫn Apple](https://developer.apple.com/help/account/capabilities/configure-sign-in-with-apple-for-the-web) | `APPLE_CLIENT_ID` là Services ID. `APPLE_CLIENT_SECRET` là JWT ký ES256 bằng khóa Sign in with Apple. [Apple REST API](https://developer.apple.com/documentation/signinwithapplerestapi) |

Khi dùng cùng backend cho nhiều nhà cung cấp, đăng ký URL callback của mỗi nhà cung cấp theo cùng một `APP_ORIGIN`. Điền đủ ID và secret cho từng phương thức bạn muốn bật.

## Nạp cấu hình vào backend

Sau khi lưu `.env`, chạy lệnh dưới đây từ thư mục gốc repo. Lệnh tạo lại riêng container backend để Spring đọc biến môi trường mới. Phiên đăng nhập hiện tại sẽ kết thúc khi backend khởi động lại.

```powershell
docker compose -f compose.yaml -f compose.dev.yaml --env-file learning-chinese-backend/.env up -d --no-deps --force-recreate backend
```

Kiểm tra [danh sách phương thức đăng nhập](http://localhost:3000/api/auth/providers). Khi Google đã được bật, kết quả có `"google"` và nút Google trên trang đăng nhập dùng được.

[OAuthClients.java](./learning-chinese-backend/src/main/java/com/learningchinese/auth/OAuthClients.java) đọc cấu hình các nhà cung cấp. [AuthForm](./learning-chinese-ui/src/components/common/auth-form.tsx) lấy danh sách đã bật từ backend để hiển thị các nút tương ứng.

## Đăng nhập quản trị

Admin đăng nhập bằng email và mật khẩu tại [trang quản trị](http://localhost:3001/login). Dùng chung MySQL với ứng dụng học nhưng tài khoản nằm trong `admin_users` và phiên nằm trong `ADMIN_SPRING_SESSION`. Flyway áp dụng [migration V4](./database/migration/V4__create_admin_accounts_and_sessions.sql) khi backend khởi động.

### Chạy với Docker Compose

Từ thư mục gốc repo, nhập email và mật khẩu riêng cho admin đầu tiên. Mật khẩu cần từ 12 đến 128 ký tự. Compose dùng cấu hình MySQL từ `learning-chinese-backend/.env`.

```powershell
$env:ADMIN_BOOTSTRAP_EMAIL = Read-Host 'Email quản trị'
$env:ADMIN_BOOTSTRAP_PASSWORD = Read-Host 'Mật khẩu quản trị' -MaskInput
docker compose --env-file learning-chinese-backend/.env up -d --build admin-frontend
```

Spring Boot tạo tài khoản mới khi email chưa có trong `admin_users`. Khởi động lại với cùng email giữ mật khẩu đã lưu. Sau khi đăng nhập thành công, có thể bỏ hai biến bootstrap khỏi cấu hình lần khởi động sau.

### Chạy từng project

Sao chép `learning-chinese-admin-backend/.env.example` thành `.env` trong cùng thư mục, rồi điền thông tin MySQL và tài khoản admin đầu tiên. Dùng hai terminal từ gốc repo.

```powershell
cd learning-chinese-admin-backend
.\gradlew.bat bootRun
```

```powershell
cd learning-chinese-admin-ui
npm ci
npm run dev
```

Backend mặc định chạy ở cổng `8081`. Nếu backend chạy ở địa chỉ khác, đặt `ADMIN_BACKEND_URL` trong `.env.local` của UI trước khi khởi động Next.js.

### Luồng đăng nhập trong mã

1. [LoginForm](./learning-chinese-admin-ui/src/app/login/login-form.tsx) lấy token CSRF rồi gửi email và mật khẩu đến Spring Boot qua [Next.js rewrite](./learning-chinese-admin-ui/next.config.ts). Trình duyệt gọi API cùng origin với giao diện.
2. [AdminSecurity](./learning-chinese-admin-backend/src/main/java/com/learningchinese/admin/auth/AdminSecurity.java) tra email qua `UserDetailsService` và xác minh mật khẩu với PBKDF2. Spring tạo phiên đăng nhập và gửi cookie `LC_ADMIN_SESSION` ở chế độ `HttpOnly`.
3. [Trang quản trị](./learning-chinese-admin-ui/src/app/page.tsx) là một Server Component. Khi tải trang, Next.js gọi `/api/admin/auth/me` để xác minh phiên. Thử tải lại trang sau khi đăng nhập, rồi đăng xuất và mở lại `/` để thấy Next.js chuyển về `/login`.

Chạy `./gradlew.bat test` trong backend admin hoặc `npx playwright install chromium` rồi `npm run test:e2e` trong UI admin để kiểm thử với H2.
