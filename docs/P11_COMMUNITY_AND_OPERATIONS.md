# P11 — Cộng đồng và vận hành

Người học chủ động tham gia bảng xếp hạng bằng tên hiển thị. Điểm chỉ được tính từ lúc tham gia. Khi rời bảng, hồ sơ xếp hạng bị xoá. Tuần học bắt đầu lúc 03:00 thứ Hai theo giờ Việt Nam. Huy hiệu và thử thách tuần lấy dữ liệu từ tiến độ học của tài khoản.

## Tệp chính

- `src/app/(app)/leaderboard/page.tsx`, `src/lib/community.ts` và `src/app/api/community/route.ts` triển khai bảng xếp hạng, huy hiệu và thử thách tuần.
- `src/components/study-reminders.tsx`, `src/app/api/push/`, `src/app/api/cron/push/`, `public/sw.js` và `.github/workflows/push.yml` triển khai nhắc học.
- `src/components/client-observability.tsx`, `src/instrumentation.ts` và `src/lib/service-log.ts` thu lỗi và số liệu gửi.
- `src/app/route.ts`, `src/app/privacy/`, `src/app/status/`, `src/app/robots.ts` và `src/app/sitemap.ts` phục vụ trang công khai và SEO.

## Triển khai

1. Chạy `db/migrations/004_community_push.sql` trên cùng dự án Supabase đang phục vụ ứng dụng sau khi đã có bảng `public."ProgressEvent"`. Cấu hình `SUPABASE_SERVICE_ROLE_KEY` ở máy chủ.
2. Đặt `NEXT_PUBLIC_SITE_URL` thành URL HTTPS chính thức trước khi build để trang giới thiệu, robots và sitemap dùng đúng tên miền.
3. Tạo cặp khoá VAPID bằng `npx web-push generate-vapid-keys`. Đặt `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (ví dụ `mailto:ops@example.org`) và `PUSH_CRON_SECRET` trên máy chủ. Giữ khoá VAPID ổn định để duy trì các đăng ký đã tạo.
4. Đặt biến GitHub Actions `CHINESE_COMPASS_APP_URL` thành URL HTTPS của ứng dụng và secret `PUSH_CRON_SECRET` trùng với máy chủ. Workflow gọi lịch gửi mỗi 15 phút. Người học có thể bật nhắc theo giờ Việt Nam cho từng thiết bị bằng trình duyệt hỗ trợ.
5. Để nhận lỗi UI, đặt `NEXT_PUBLIC_SENTRY_DSN` trước khi build. Để thu lỗi máy chủ và số liệu dispatch, đặt `LOGTAIL_INGEST_HOST` (host HTTPS của Better Stack) và `LOGTAIL_SOURCE_TOKEN`. Báo cáo chỉ có mã sự kiện chung và số đếm.

## Kiểm thử

- Build bằng `npm run build`, khởi động bằng `npm start` và chạy `npx playwright test tests/p11-platform.spec.ts --reporter=line`.
- Với hai tài khoản test có quyền truy cập môi trường staging, kiểm tra vào/rời bảng, ẩn điểm trước ngày đăng ký, đổi tên, và chuyển chế độ tuần/tất cả.
- Trên thiết bị QA dùng HTTPS, kiểm tra cấp quyền, đặt giờ, mở thông báo vào `/today` và tắt đăng ký. Dùng project observability QA để kiểm tra sự kiện thử nghiệm.
- Với Chrome đã cài, chạy `npx lighthouse@13.6.0 http://localhost:3000 --output=json --output-path=lighthouse-p11.json`. Dùng cấu hình mobile mặc định và mốc 95 cho Performance, Accessibility, Best Practices và SEO.

## Quyết định và giới hạn vận hành

- Dùng XP đã đồng bộ để giữ cách tính điểm nhất quán với lịch sử học. Kết quả xếp hạng phụ thuộc độ tin cậy của sự kiện XP do ứng dụng đồng bộ.
- Phục vụ landing dưới dạng HTML tĩnh vì nội dung và liên kết của trang hoạt động trực tiếp trên trình duyệt. Cách này giảm thời gian xử lý JavaScript trước khi khách có thể tương tác.
- Web Push phụ thuộc quyền thiết bị và lịch của GitHub Actions. Sự cố hạ tầng hoặc lịch chạy trễ có thể làm thông báo đến muộn hoặc bỏ qua lượt gửi trong ngày.

## Kết quả cục bộ

- Build production, typecheck và lint các tệp P11 đã qua. Ba test Playwright P11 đã qua trên bản production cuối.
- Lighthouse mobile trên trang giới thiệu đạt 100 cho Performance, Accessibility, Best Practices và SEO.
- Migration đã qua kiểm tra cục bộ về quyền truy cập, mốc tính XP và việc rời bảng. Chromium đã chạy qua luồng cộng đồng và nhắc học bằng dịch vụ giả lập.
- Lượt chạy toàn bộ suite trên bản production trước tối ưu HTML có 14 test qua, 5 lỗi ở lịch học và demo, 9 test bỏ qua. Kiểm thử tích hợp với Supabase, Web Push và dịch vụ quan sát thật cần môi trường QA đã cấu hình.
