# P0 — Mốc hiện trạng và nguồn chuẩn

Người học vào ứng dụng qua trang đăng nhập và Today. Các nhóm tính năng gồm lộ trình và tiến độ, luyện phát âm và nói, từ vựng và chữ Hán, ngữ pháp, nghe, đọc, luyện thi, Resource Hub, cộng đồng và cài đặt. [Đối chiếu từng giai đoạn và bằng chứng kiểm thử](./FULL_GAP_AUDIT.md)

| Nhóm | Route tiêu biểu | Dữ liệu |
|---|---|---|
| Tài khoản và lịch học | `/auth/sign-in`, `/onboarding`, `/today`, `/plan`, `/settings` | Supabase Auth, Profile, StudyPlan và dữ liệu local theo tài khoản |
| Tiến độ và kỹ năng | `/progress-overview`, `/speaking-gym`, `/pinyin`, `/vocab`, `/dictation`, `/reading`, `/grammar` | ProgressEvent, tài sản học liệu đóng gói, IndexedDB và Voice Diary Storage |
| Đánh giá và nguồn ngoài | `/assessment`, `/hsk-mock`, `/resources`, `/admin/resources` | Bộ đề tự biên soạn, external_resources, resource_links, resource_suggestions |
| Cộng đồng và vận hành | `/leaderboard`, `/api/cron/resources`, `/api/cron/push` | leaderboard_members, study_push_devices và GitHub Actions |

## Nguồn và phạm vi

- Chuẩn năng lực GF0025‑2021 dùng cho đối chiếu kho từ và chữ. Đề cương kỳ thi CTI là nguồn riêng. Ứng dụng lưu ngày tra và URL nguồn ở `data/hsk-standard.json`. [Chuẩn năng lực của Bộ Giáo dục Trung Quốc](https://hudong.moe.gov.cn/jyb_xwfb/moe_2082/siju/yywzxxgls/ztzl_yywzgfbz/202111/t20211118_580755.html) · [Đề cương CTI](https://download.chinesetest.cn/newhsk-site/Syllabus/H_DG_1110.pdf)
- CTI công bố kỳ thi HSK 3.0 chính thức toàn cầu ngày 13/12/2026. Đề cương ghi tháng áp dụng 07/2026. Trang luyện thi hiển thị mốc công bố và nhắc xác nhận với điểm thi. [Thông báo CTI](https://old.chinesetest.cn/gonewcontent.do?flag=kdnew&id=51336883)
- Báo cáo xác định các chức năng nên giữ, các phần cần sửa và những chức năng dịch vụ cần ẩn cho tới khi đủ cấu hình. Chi phí phụ thuộc hạn mức đọc dữ liệu, file ghi âm và nhà cung cấp nhận diện/chấm bài. [Giới hạn và việc còn mở](./OPEN_QUESTIONS.md)
