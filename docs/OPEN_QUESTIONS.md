# Câu hỏi còn mở

## P7 Resource Hub

- Mục tiêu 90% HSK 1–2 cần kiểm chứng theo từng URL. Danh mục ban đầu xác minh được 13 trên 554 từ duy nhất trong kho hiện tại. Script tìm được 531 ứng viên tiếp theo trong CC-CEDICT. CMS chỉ tính từ có nguồn đang hoạt động và đã xuất bản. MDBG cấm truy cập tự động, nên các ứng viên này cần xác minh thủ công hoặc chuyển sang một nguồn cho phép kiểm tra hàng loạt. [Điều khoản trên trang MDBG](https://www.mdbg.net/chinese/dictionary?page=about)
- Mẫu Hanzii và Chinese Grammar Wiki trả 403 trong lúc kiểm tra. Mẫu Tatoeba chưa xác nhận được kết quả. Các mẫu chưa xác minh được giữ ngoài danh mục xuất bản.
- Danh mục video hiện có học liệu nhập môn về thanh điệu và chào hỏi. Cần bổ sung học liệu đã kiểm chứng cho các chủ đề và điểm ngữ pháp khác, gồm nguồn giải thích bằng tiếng Việt.
- GitHub Actions đã chạy thành công trên production. Migration 007 đã khôi phục RPC lưu nháp CMS, tham gia cộng đồng và bảng xếp hạng trên production.

## Auth và Voice Diary

- Google Sign-In đã bật ở Supabase production. Cần xác nhận một lượt chọn tài khoản Google thật đi hết callback và vào dashboard. Lượt đó cần người sở hữu tài khoản xác thực trên trang Google. [Hướng dẫn Google OAuth của Supabase](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)
- Migration 006 đã áp dụng trên production và bucket `voice-diary` đã chuyển sang private. Kiểm thử xác nhận chủ bản ghi có thể tải lên, tạo URL ký và xóa tệp. Tài khoản khác và khách bị chặn.
- Bản ghi chỉ có URL `blob:` từ bản cũ không thể phục hồi sau khi đã đóng trang. Metadata cloud cũ có đường dẫn bắt đầu bằng ID chủ sở hữu vẫn mở được bằng client mới.
