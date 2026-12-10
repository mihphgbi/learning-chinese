# Docker dev

Chạy từ thư mục gốc repo với Docker Desktop hoặc Docker Engine có Docker Compose 2.24.4 trở lên. Cả Spring Boot và Docker Compose đọc cấu hình từ `learning-chinese-backend/.env`.

Nếu volume MySQL dev mới, [khởi tạo database](#khởi-tạo-database-mysql) trước khi bật Watch.

```powershell
docker compose -f compose.yaml -f compose.dev.yaml --env-file learning-chinese-backend/.env up --build --watch
```

Mở [frontend](http://localhost:3000) và [kiểm tra backend](http://localhost:8080/actuator/health). Giữ cửa sổ lệnh mở để Compose theo dõi các thay đổi.

Xem [cấu hình đăng nhập](./LOGIN.md) để thiết lập các nhà cung cấp OAuth cho Docker dev.

- **Frontend.** Sửa tiêu đề trong `learning-chinese-ui/src/app/page.tsx`. Compose đồng bộ file vào container và Next.js cập nhật trang bằng Fast Refresh.
- **Backend.** Sửa một lớp trong `learning-chinese-backend/src/main/java`. Compose đồng bộ file và khởi động lại container. Gradle `bootRun` biên dịch phần thay đổi và Spring Boot nạp phiên bản mới. Compose áp dụng quy trình tương tự cho SQL trong `database/queries/`. Áp dụng thay đổi schema thủ công trên MySQL.
- **Dependency.** Compose tự build lại image tương ứng nếu đổi `build.gradle`, Gradle Wrapper, `package.json`, lockfile hoặc Dockerfile.

Môi trường dev dùng project `learning-chinese-dev` với volume MySQL riêng. Nếu tài khoản MySQL trong Docker khác tài khoản dùng khi chạy Spring Boot trực tiếp, đặt `DOCKER_DB_USER` và `DOCKER_DB_PASSWORD` trong file `.env`. Ví dụ, `DOCKER_DB_USER=learning_chinese`. MySQL Docker mặc định dùng cổng `3306` trên máy. Dừng dịch vụ MySQL trên máy nếu dịch vụ đó đang dùng cổng `3306`. Nếu stack production đang chiếm cổng `3000`, `8080` hoặc `3306`, dừng stack đó trước khi chạy dev.

Bấm `Ctrl+C` để dừng Watch. MySQL và Redis giữ dữ liệu trong các volume riêng. Redis bật append-only file (AOF) để lưu phiên người học trên đĩa.

## Chuyển phiên người học sang Redis

Với môi trường Docker dev đã có phiên MySQL, build backend mới và khởi động Redis từ gốc repo.

```powershell
docker compose -f compose.yaml -f compose.dev.yaml --env-file learning-chinese-backend/.env build backend
docker compose -f compose.yaml -f compose.dev.yaml --env-file learning-chinese-backend/.env up -d --wait redis
```

Dừng riêng backend người học để dữ liệu phiên MySQL ổn định trong khi sao chép. Tác vụ Gradle dùng Java 21 và giữ ID của phiên còn hiệu lực, nên trình duyệt tiếp tục dùng được cookie cũ. Nếu Redis dev dùng cổng khác, đặt `REDIS_PORT` trong terminal trước khi chạy tác vụ.

```powershell
docker compose -f compose.yaml -f compose.dev.yaml --env-file learning-chinese-backend/.env stop backend
$legacySessions = Get-Content database/migration/export-learner-sessions-for-v7.sql | docker compose -f compose.yaml -f compose.dev.yaml --env-file learning-chinese-backend/.env exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" exec mysql --batch --skip-column-names --user="$MYSQL_USER" "$MYSQL_DATABASE"'
if ($LASTEXITCODE -ne 0) { throw 'Xuất phiên MySQL thất bại.' }
$legacySessions | .\learning-chinese-backend\gradlew.bat -p learning-chinese-backend --quiet copyLearnerSessions
if ($LASTEXITCODE -ne 0) { throw 'Sao chép phiên sang Redis thất bại.' }
Remove-Variable legacySessions
```

Khi tác vụ sao chép hoàn tất, khởi động backend mới. Tải lại frontend để kiểm tra phiên cũ, rồi chạy `restart backend` và tải lại lần nữa.

```powershell
docker compose -f compose.yaml -f compose.dev.yaml --env-file learning-chinese-backend/.env up -d --wait backend
docker compose -f compose.yaml -f compose.dev.yaml --env-file learning-chinese-backend/.env restart backend
```

Sau khi kiểm tra, áp dụng script xóa hai bảng phiên cũ của người học.

```powershell
Get-Content database/migration/V7__drop_learner_session_tables.sql | docker compose -f compose.yaml -f compose.dev.yaml --env-file learning-chinese-backend/.env exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" exec mysql --user="$MYSQL_USER" "$MYSQL_DATABASE"'
```

Khi chạy backend trực tiếp trên máy với Redis của Compose dev, kết nối mặc định là `redis://127.0.0.1:6379`. Nếu đặt `REDIS_PORT` khác cho Compose dev, đặt `REDIS_URL` tương ứng trong `learning-chinese-backend/.env`.

Có thể chạy kiểm thử restart và đăng xuất với Redis thật từ gốc repo.

```powershell
docker compose -f compose.yaml -f compose.dev.yaml --env-file learning-chinese-backend/.env up -d --wait redis
$env:TEST_REDIS_URL = 'redis://127.0.0.1:6379'
Push-Location learning-chinese-backend
.\gradlew.bat test --tests '*PersistentSessionsTests' --rerun
Pop-Location
Remove-Item Env:TEST_REDIS_URL
```

## Khởi tạo database MySQL

Trên database rỗng, chạy `database/schema.sql` rồi `database/seed.sql` để tạo bảng và nạp danh mục HSK1–HSK9. Chạy từ gốc repo để khởi tạo volume dev. Nếu dùng Compose mặc định, bỏ `-f compose.yaml -f compose.dev.yaml` khỏi cả hai lệnh.

```powershell
docker compose -f compose.yaml -f compose.dev.yaml --env-file learning-chinese-backend/.env up -d --wait mysql
Get-Content database/schema.sql,database/seed.sql | docker compose -f compose.yaml -f compose.dev.yaml --env-file learning-chinese-backend/.env exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" exec mysql --user="$MYSQL_USER" "$MYSQL_DATABASE"'
```

Với database đã có dữ liệu, chạy thủ công các câu SQL cần thiết để cập nhật database trước khi khởi động phiên bản backend mới.
