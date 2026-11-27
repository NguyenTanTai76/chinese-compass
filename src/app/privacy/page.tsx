import Link from "next/link";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Quyền riêng tư" };

export default function PrivacyPage() {
  return <main className="mx-auto max-w-2xl space-y-4 p-6">
    <Link prefetch={false} className="underline" href="/">Về Chinese Compass</Link>
    <h1 className="text-3xl font-bold">Quyền riêng tư</h1>
    <p>Tiến độ gắn với tài khoản dùng để đồng bộ việc học. Bảng xếp hạng mặc định tắt. Khi tham gia, bạn chia sẻ tên hiển thị và XP tích lũy kể từ lúc tham gia, và có thể rời trong mục Cộng đồng.</p>
    <p>Nhắc học chỉ gửi tới thiết bị đã đăng ký. Bạn có thể đổi giờ hoặc tắt tại Cài đặt. Âm thanh hoặc văn bản bài học gửi qua chức năng nhận xét AI khi bạn chủ động chọn gửi.</p>
    <p>Khi được cấu hình, hệ thống quan sát nhận loại lỗi hoặc số lượt xử lý, cùng thông tin kỹ thuật do trình duyệt và dịch vụ cung cấp. Nội dung bài làm nằm ngoài dữ liệu quan sát ứng dụng.</p>
    <p>Bạn có thể xem tùy chọn xóa tài khoản trong Cài đặt.</p>
  </main>;
}
