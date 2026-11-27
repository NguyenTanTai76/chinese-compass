# Giấy phép và điều khoản của Resource Hub

Danh mục ban đầu được kiểm chứng ngày 27/11/2026. Thời điểm kiểm chứng của mỗi mục nằm trong trường `verified_at`. Tên kênh được ghi cạnh video.

- YouTube dùng trình phát nhúng chính thức qua `youtube-nocookie.com`, chỉ khởi tạo khi người học chọn Phát video. Mẫu Yoyo Chinese được đối chiếu trang xem, phản hồi oEmbed, khung nhúng, thời lượng và metadata phụ đề. [Điều khoản YouTube](https://www.youtube.com/t/terms)
- Bilibili mở ở tab mới. Mẫu 吴迪普通话培训 được đối chiếu trang xem và metadata chính thức, dài 289 giây. [Điều khoản Bilibili](https://www.bilibili.com/blackboard/protocal/licence.html)
- YouGlish chỉ dùng link-out. Widget có yêu cầu điều khoản riêng cho ứng dụng di động và sử dụng thương mại. [YouGlish](https://youglish.com/)
- Forvo và MDBG chỉ dùng link-out. Dữ liệu CC-CEDICT dùng trong từ điển ngoại tuyến được phân phối theo CC BY-SA 4.0. [Forvo](https://forvo.com/terms-and-conditions/) · [MDBG CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict)
- Transcript do người học nhập được xử lý trong trình duyệt. Link-out gửi từ khóa khi người học chủ động mở liên kết. Link mở tab mới sử dụng `noopener noreferrer`.

Khi thêm nguồn vào CMS, kiểm tra nội dung, quyền sử dụng, ngôn ngữ và mức độ phù hợp. Chạy Xác minh lại rồi Duyệt và xuất bản. Kết quả kiểm tra định kỳ phản ánh tình trạng truy cập và khả năng nhúng mà nhà cung cấp báo về.

## Vận hành P7

Áp dụng `db/migrations/003_resource_hub.sql` vào project Supabase được cấu hình cho Chinese Compass. Gán `app_metadata.resource_admin=true` cho tài khoản quản trị qua Supabase Admin API. Mở `/admin/resources` để quản lý danh mục và đề xuất.

Đặt `RESOURCE_CRON_SECRET` ở ứng dụng và GitHub Actions secrets. Thêm biến GitHub Actions `RESOURCE_HUB_APP_URL` bằng URL gốc của ứng dụng đã triển khai. Workflow kiểm tra theo lô; nguồn trả lỗi hoặc chặn xác minh tạm thời sẽ ẩn khỏi menu, vẫn xuất hiện trong CMS để kiểm tra lại. Mỗi lượt cron tự động kiểm tra tối đa một URL MDBG theo thời gian chờ do nhà cung cấp công bố. [Robots của MDBG](https://www.mdbg.net/robots.txt)

Chạy `node --experimental-strip-types scripts/resource-candidates.mjs` để đếm ứng viên HSK 1–2 từ bản CC-CEDICT cục bộ. Thêm số lượng và vị trí bắt đầu, ví dụ `5 0`, để kiểm tra một lô URL thực. Script in JSON theo từng dòng và cách các yêu cầu MDBG ít nhất 5 giây. Kết quả kiểm tra mới vẫn cần duyệt nội dung trong CMS.

## Audio học liệu P8

Các clip có nhãn **Audio AI** được tổng hợp từ văn bản học liệu trong repo bằng Microsoft Edge TTS. Có thể tạo lại bằng `python scripts/build-p8-audio.py` sau khi cài `edge-tts`. Tính năng đọc thành tiếng phân tích micro trong trình duyệt. [Công cụ tạo audio Edge TTS](https://github.com/rany2/edge-tts)
