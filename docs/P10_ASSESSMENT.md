# P10 Luyện thi và đánh giá

## Dùng trong ứng dụng

1. Mở **Thi thử HSK**, chọn HSK 3.0, HSK 2.0, HSK Speaking, HSKK hoặc TOCFL.
2. Chọn cấp và bắt đầu đề. Đề nghe–đọc có đồng hồ, tự nộp khi hết giờ và hiển thị điểm từng phần sau khi nộp. Các đề HSK 3.0 từ cấp 3 có mục nhập bài viết trong thời gian làm đề và tùy chọn gửi rubric AI sau khi nộp.
3. Với đề nói, thu và nghe lại trên thiết bị. Bấm gửi bản ghi nếu muốn tạo transcript, sau đó kiểm tra văn bản trước khi gửi AI để góp ý. HSKK có bài đọc thành tiếng dùng bộ phân tích thanh điệu cục bộ.
4. Mở **Mốc đánh giá** để đo baseline và xem các mốc ngày 30, 60, 90, 180, 365. Các mốc dùng một đề nghe–đọc cố định để điểm có thể đối chiếu. Ngày được tính theo lịch Việt Nam. Tốc độ nói từ bản ghi và transcript có thể lưu riêng làm baseline trên thiết bị, với mục tiêu tham khảo cao hơn 10%.
5. Khi có kết quả Gate Test đạt từ 80%, chọn tên hiển thị và tải PDF ở mục **Chứng nhận hoàn thành cấp độ**. PDF là chứng nhận học tập nội bộ. Gate Test hiện có ngân hàng cho HSK 1–2.

## Phạm vi và cách kiểm tra

- HSK 3.0 có đề luyện ngắn cho cấp 1–6 và nhóm 7–9. HSK 2.0 dùng ngân hàng hiện có cho cấp 1–4, giữ đề HSK 1 gồm 40 câu. TOCFL hiện có đề ngắn Band A (A2) bằng chữ phồn thể và audio giọng Đài Loan. Các đề tự biên soạn dùng để luyện kỹ năng, thời lượng và điểm là của ứng dụng. [HSK 3.0](https://www.chinesetest.cn/hsk) · [HSKK](https://admin.chinesetest.cn/gosign.do?id=1&lid=0) · [TOCFL](https://tocfl.edu.tw/assets/files/literature/TOCFL_ENG_2023.pdf)
- AI nhận xét từ vựng, ngữ pháp và mức độ đáp ứng đề từ transcript. Độ trôi chảy và thanh điệu cần dữ liệu âm thanh. Chấm thanh điệu ở bài đọc thành tiếng là ước tính cục bộ. Tốc độ từ transcript còn phụ thuộc độ chính xác của nhận dạng.
- Kết quả nghe–đọc, baseline và Gate Test dùng kho tiến độ đã có. PDF xuất trên thiết bị. Thay đổi này không cần migration.
- Để chạy các kiểm tra tự động, dùng `node --experimental-strip-types --experimental-loader ./test-loader.mjs --test src/lib/__tests__/assessment.test.ts src/lib/__tests__/p8-learning.test.ts`. Muốn dùng AI và nhận dạng giọng nói thực, cấu hình các provider hiện có của ứng dụng.
