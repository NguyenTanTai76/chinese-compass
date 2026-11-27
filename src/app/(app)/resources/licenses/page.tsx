import Link from "next/link";

export default function ResourceLicensesPage() {
  return <article className="mx-auto max-w-3xl space-y-4">
    <Link href="/resources" className="text-sm underline">Về Resource Hub</Link>
    <h1 className="text-2xl font-bold text-primary">Giấy phép và điều khoản</h1>
    <p>Video YouTube dùng trình phát do YouTube cung cấp và chỉ tải khi bạn bấm Phát video.
      Nguồn Bilibili, YouGlish, Forvo và MDBG mở ở tab riêng. Tên kênh và nguồn được ghi cạnh từng học liệu.</p>
    <p>Transcript do bạn nhập dùng trong phiên học trên thiết bị. Khi bạn tự mở một liên kết tra từ, nguồn bên ngoài nhận từ khóa trong URL.</p>
    <ul className="list-disc space-y-1 pl-6">
      <li><a className="underline" href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">Điều khoản YouTube</a></li>
      <li><a className="underline" href="https://www.bilibili.com/blackboard/protocal/licence.html" target="_blank" rel="noopener noreferrer">Điều khoản Bilibili</a></li>
      <li><a className="underline" href="https://forvo.com/terms-and-conditions/" target="_blank" rel="noopener noreferrer">Điều khoản Forvo</a></li>
      <li><a className="underline" href="/p6/sources.txt">Nguồn và giấy phép bộ từ điển, dữ liệu nét chữ</a></li>
    </ul>
  </article>;
}
