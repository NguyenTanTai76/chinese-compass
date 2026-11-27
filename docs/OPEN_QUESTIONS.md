# Câu hỏi còn mở

## P7 Resource Hub

- Mục tiêu 90% HSK 1–2 cần kiểm chứng theo từng URL. Danh mục ban đầu xác minh được 13 trên 554 từ duy nhất trong kho hiện tại. Script tìm được 531 ứng viên tiếp theo trong CC-CEDICT. Báo cáo CMS chỉ tính các từ có nguồn đang hoạt động và đã xuất bản. MDBG công bố thời gian chờ 5 giây giữa các yêu cầu tự động, vì vậy cần thực hiện theo lô hoặc tìm nguồn tra cứu có phương thức kiểm chứng phù hợp cho cả danh sách.
- Mẫu Hanzii và Chinese Grammar Wiki trả 403 trong lúc kiểm tra. Mẫu Tatoeba chưa xác nhận được kết quả. Các mẫu chưa xác minh được giữ ngoài danh mục xuất bản.
- Danh mục video hiện có học liệu nhập môn về thanh điệu và chào hỏi. Cần bổ sung học liệu đã kiểm chứng cho các chủ đề và điểm ngữ pháp khác, gồm nguồn giải thích bằng tiếng Việt.
- GitHub Actions đã chạy thành công trên production. Kết nối quản trị hiện tại vẫn cần quyền SQL của đúng project để cài RPC lưu nháp. Ứng dụng có đường lưu dự phòng đã kiểm thử trên production.

## Auth và Voice Diary

- Google Sign-In hiện tắt ở Supabase. Khi có OAuth client riêng cho ứng dụng, đi tới Authentication → Providers → Google của đúng project, khai báo Client ID và Client Secret, rồi dùng URL callback do Supabase hiển thị trong Google Cloud. Giữ đăng nhập email trong thời gian chờ. [Hướng dẫn Google OAuth của Supabase](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)
- Để hoàn tất Voice Diary riêng tư trên production, cần áp dụng `db/migrations/006_private_voice_diary.sql` và chuyển bucket `voice-diary` sang private. Sau đó kiểm tra bằng hai tài khoản và một yêu cầu không đăng nhập, rồi đặt `NEXT_PUBLIC_VOICE_DIARY_PRIVATE=true` và build lại để mở upload. Migration đã kiểm tra trên PostgreSQL cục bộ. Phiên quản trị Supabase hiện chưa có quyền SQL trên project production.
- Bản ghi chỉ có URL `blob:` từ bản cũ không thể phục hồi sau khi đã đóng trang. Metadata cloud cũ có đường dẫn bắt đầu bằng ID chủ sở hữu vẫn mở được bằng client mới.
