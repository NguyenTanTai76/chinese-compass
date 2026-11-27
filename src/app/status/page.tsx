import Link from "next/link";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Trạng thái dịch vụ" };

export default function StatusPage() {
  return <main className="mx-auto max-w-2xl space-y-4 p-6">
    <Link prefetch={false} className="underline" href="/">Về Chinese Compass</Link>
    <h1 className="text-3xl font-bold">Trạng thái dịch vụ</h1>
    <p>Trang đang phản hồi. Cộng đồng và nhắc học hiển thị trạng thái truy cập ngay trong từng tính năng.</p>
    <p>Học liệu đã tải có thể dùng khi mất mạng. Nhận xét AI phụ thuộc nhà cung cấp và kết nối tại thời điểm gửi.</p>
  </main>;
}
