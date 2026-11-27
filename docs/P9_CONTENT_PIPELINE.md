# Pipeline học liệu P9

Đối chiếu với chuẩn năng lực GF0025‑2021. Danh sách MIT trong `data/p9` là bản OCR do Pleco cung cấp. Đề cương thi mới của CTI là một nguồn riêng. [Chuẩn Bộ Giáo dục Trung Quốc](https://hudong.moe.gov.cn/jyb_xwfb/moe_2082/siju/yywzxxgls/ztzl_yywzgfbz/202111/t20211118_580755.html) · [Bản OCR và giấy phép](https://github.com/elkmovie/hsk30) · [Đề cương CTI](https://download.chinesetest.cn/newhsk-site/Syllabus/H_DG_1110.pdf)

- **Danh sách chuẩn HSK 1–3** trong mục Từ vựng có 2.245 dòng đối chiếu. Có thể lọc mục thiếu nghĩa trong kho và mở từ điển để tra thêm. Ba bài đọc mới có bản dịch Việt, câu hỏi và MP3 do Edge TTS tổng hợp.
- Báo cáo dùng tách từ khớp dài nhất trên toàn bộ bảng mức và tính cả token Hán chưa nhận diện là ngoài cấp. Tỷ lệ là tỷ lệ trên số token. Câu tiếng Việt thuần, chẳng hạn một số đề viết, vẫn có trong mẫu duyệt và nằm ngoài mẫu số.
- Kho hiện có đánh dấu pinyin cần đối chiếu khi khác kết quả pinyin-pro, kể cả trường hợp biến điệu hoặc cách đọc theo ngữ cảnh. Nháp mới dùng dấu thanh từ điển. Ngưỡng từ ngoài cấp của nháp là dưới 5%.
- CMS `/admin/content` mở cho tài khoản có `app_metadata.content_admin=true` hoặc `resource_admin=true`. Mẫu xấp xỉ 8% mỗi cấp, ghim học liệu P9 mới. Quyết định đã duyệt/cần sửa lưu trên trình duyệt theo tài khoản và dấu vân tay nội dung. Xuất/nhập JSON để chuyển quyết định giữa thiết bị.

## Chạy pipeline với Node 22.15 trở lên

```powershell
node --experimental-strip-types scripts/p9-content.mjs report
node --experimental-strip-types scripts/p9-content.mjs report --check
node --experimental-strip-types scripts/p9-content.mjs prompt 1
node --experimental-strip-types scripts/p9-content.mjs drafts data/p9/draft-samples.json
```

Có thể gửi yêu cầu sinh nháp đến Groq bằng lệnh `generate 1 3` khi đã cấp `GROQ_API_KEY` và `P9_GROQ_MODEL`. Lệnh xuất mảng JSON để lưu và chạy tiếp qua `drafts`. Chỉ gửi chỉ dẫn và danh sách từ gốc. Cần duyệt tiếng Việt, độ tự nhiên, nội dung và giọng đọc trước khi thêm nháp vào kho học. [Groq Chat Completions](https://console.groq.com/docs/api-reference)

Tạo audio bằng `python scripts/build-p8-audio.py --only '^reading-p9-'` sau khi cài `edge-tts`. Danh mục audio lưu văn bản gốc và mã giọng. Báo cáo kiểm tra đúng văn bản và có tệp MP3.
