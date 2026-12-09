# Docker dev

Chạy từ thư mục gốc repo với Docker Desktop hoặc Docker Engine có Docker Compose 2.24.4 trở lên. Cả Spring Boot và Docker Compose đọc cấu hình từ `learning-chinese-backend/.env`.

```powershell
docker compose -f compose.yaml -f compose.dev.yaml --env-file learning-chinese-backend/.env up --build --watch
```

Mở [frontend](http://localhost:3000) và [kiểm tra backend](http://localhost:8080/actuator/health). Giữ cửa sổ lệnh mở để Compose theo dõi các thay đổi.

Xem [cấu hình đăng nhập](./LOGIN.md) để thiết lập các nhà cung cấp OAuth cho Docker dev.

- **Frontend.** Sửa tiêu đề trong `learning-chinese-ui/src/app/page.tsx`. Compose đồng bộ file vào container và Next.js cập nhật trang bằng Fast Refresh.
- **Backend.** Sửa một lớp trong `learning-chinese-backend/src/main/java`. Compose đồng bộ file và khởi động lại container. Gradle `bootRun` biên dịch phần thay đổi và Spring Boot nạp phiên bản mới. Compose áp dụng quy trình tương tự cho SQL trong `database/queries/` và migration mới trong `database/migration/`. Phiên đăng nhập lưu trong bộ nhớ sẽ hết khi backend khởi động lại.
- **Dependency.** Compose tự build lại image tương ứng nếu đổi `build.gradle`, Gradle Wrapper, `package.json`, lockfile hoặc Dockerfile.

Môi trường dev dùng project `learning-chinese-dev` với volume MySQL riêng. Nếu tài khoản MySQL trong Docker khác tài khoản dùng khi chạy Spring Boot trực tiếp, đặt `DOCKER_DB_USER` và `DOCKER_DB_PASSWORD` trong file `.env`. Ví dụ, `DOCKER_DB_USER=learning_chinese`. MySQL Docker mặc định dùng cổng `3306` trên máy. Dừng dịch vụ MySQL trên máy nếu dịch vụ đó đang dùng cổng `3306`. Nếu stack production đang chiếm cổng `3000`, `8080` hoặc `3306`, dừng stack đó trước khi chạy dev.

Bấm `Ctrl+C` để dừng Watch. MySQL giữ dữ liệu trong volume để dùng lại lần sau.
