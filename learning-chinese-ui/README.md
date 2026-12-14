# Giao diện người học

## Cấu trúc mã nguồn

```text
src/
├── app/                  Route, layout và mã hỗ trợ từng trang
│   ├── (auth)/           Đăng nhập và đăng ký
│   └── (learner)/        Trang chủ, bài học và luyện tập
├── constants/            Đường dẫn trang, cấu hình kết nối, mã lỗi và dữ liệu tĩnh
├── services/             Hàm gọi API Spring Boot và kiểu dữ liệu trao đổi
│   ├── auth/             Đăng nhập, đăng ký và quản lý phiên
│   ├── users/            Hồ sơ và trình độ
│   ├── lessons/          Danh sách bài học và bộ thẻ từ vựng
│   ├── practice/         Phiên luyện tập và câu trả lời
│   └── http/             Gửi request và xử lý dữ liệu trả về
├── hooks/                Hook dùng chung để tải dữ liệu
├── components/
│   ├── common/           Component dùng chung, gồm giao diện đăng nhập và đăng ký
│   └── layout/           Khung giao diện và provider dùng toàn ứng dụng
└── theme/                Token màu, kiểu chữ và cấu hình giao diện
```

Link đăng nhập và layout dùng chung `LOGIN_PATH` từ [constants/paths.ts](./src/constants/paths.ts). Các hàm trong `services/` ghi đường dẫn ngay tại lời gọi API. `next.config.ts` khai báo các đường dẫn Next.js chuyển tiếp tới backend. Token màu và kiểu chữ nằm trong [theme/tokens.ts](./src/theme/tokens.ts).

## Tìm chỗ xử lý route

Next.js App Router tạo URL từ vị trí của `page.tsx`. Thư mục trong dấu ngoặc tròn là [nhóm route](https://nextjs.org/docs/app/api-reference/file-conventions/route-groups) và được lược khỏi URL. Import bắt đầu bằng `@/` trỏ đến `src/` theo [tsconfig.json](./tsconfig.json).

| URL | Tệp route trong `src/app/` |
| --- | --- |
| `/` | `(learner)/page.tsx` |
| `/login` | `(auth)/login/page.tsx` |
| `/register` | `(auth)/register/page.tsx` |
| `/bai-hoc` | `(learner)/bai-hoc/page.tsx` |
| `/bai-hoc/123` | `(learner)/bai-hoc/[lessonId]/page.tsx` |
| `/luyen-tap` | `(learner)/luyen-tap/page.tsx` |
| `/luyen-tap/on-tu-vung` | `(learner)/luyen-tap/on-tu-vung/page.tsx` |
| `/luyen-tap/trac-nghiem` | `(learner)/luyen-tap/trac-nghiem/page.tsx` |

- **Khai báo trang.** Đặt màn hình trong `page.tsx` và đặt mã hỗ trợ cạnh route trong `app/`. Ví dụ, route `/bai-hoc/123` đọc `lessonId` bằng `useParams()` rồi truyền giá trị đó cho component tải bộ thẻ trong cùng tệp. [Trang chi tiết bài học](./src/app/\(learner\)/bai-hoc/%5BlessonId%5D/page.tsx)
- **Điều hướng.** Danh sách bài học dùng `Link` của Next.js với đường dẫn `/bai-hoc/<id>`. Trang chi tiết dùng `notFound()` khi ID sai hoặc API trả về `404`. [Danh sách bài học](./src/app/\(learner\)/bai-hoc/page.tsx)
- **Phiên đăng nhập.** Hai layout đọc trạng thái phiên từ refresh token lưu trong `sessionStorage` của tab. Layout `(learner)` chuyển tới `/login` khi thiếu phiên. Layout `(auth)` chuyển người có phiên về trang chủ. [Layout người học](./src/app/%28learner%29/layout.tsx) · [Layout đăng nhập](./src/app/%28auth%29/layout.tsx)
- **Trình độ.** Layout `/luyen-tap` tải hồ sơ một lần cho nhóm trang. Các trang con đọc trình độ qua `usePracticeLevel()`. [Layout luyện tập](./src/app/%28learner%29/luyen-tap/layout.tsx)
- **Gọi API.** Ví dụ, màn hình Bài học gọi `getLessonCatalog(signal)` để tải dữ liệu từ `/api/lessons`. Request cần xác thực làm mới access token khi thiếu token hoặc khi Spring Boot báo token đã hết hạn. Spring Security kiểm tra quyền truy cập ở mỗi request. [Dịch vụ bài học](./src/services/lessons/service.ts) · [Phiên người học](./src/services/auth/session.ts)
- **Định tuyến API.** `rewrites()` trong [next.config.ts](./next.config.ts) chuyển tiếp các API người dùng, bài học và luyện tập tới Spring Boot qua `BACKEND_URL`.

## Chạy thử

Chạy `npm.cmd run dev` trong thư mục này khi backend Spring Boot đang chạy. Mở `/bai-hoc` trước khi đăng nhập để thấy layout chuyển về `/login`. Sau khi đăng nhập và chọn HSK1, bấm **Mở bài học** rồi chọn một bài để xem route động. Tải lại trong cùng tab rồi mở Network để xem request lấy bài học tự làm mới access token.

Chạy `npm.cmd run test:e2e` để Playwright kiểm tra các luồng trên với backend dùng dữ liệu kiểm thử.
