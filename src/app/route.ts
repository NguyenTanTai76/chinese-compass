import { siteUrl } from "@/lib/site-url";

export const dynamic = "force-static";

const title = "Chinese Compass – Học tiếng Trung cho người Việt";
const description = "Lộ trình học tiếng Trung cho người Việt, từ bốn thanh điệu đầu tiên đến luyện nói và luyện thi HSK.";
const origin = siteUrl();
const topics = [
  ["Luyện phản xạ nói", "Nghe câu hỏi, trả lời thành tiếng rồi nghe lại bản ghi để tự đối chiếu."],
  ["Đọc và nghe theo cấp", "Đọc theo audio từng câu, tra từ ngay trong bài và luyện chính tả khi cần."],
  ["Ôn từ và luyện thi HSK", "Ôn flashcard theo lịch, làm đề luyện có đồng hồ và theo dõi kết quả qua từng mốc."],
];

export function GET() {
  return new Response(`<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#173f36">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="vi_VN">
  <meta property="og:site_name" content="Chinese Compass">
  <meta name="twitter:card" content="summary">
  ${origin ? `<link rel="canonical" href="${origin}/">
  <meta property="og:url" content="${origin}/">
  <meta property="og:image" content="${origin}/icon-512.png">` : ""}
  <link rel="icon" href="/icon.svg" type="image/svg+xml">
  <link rel="manifest" href="/manifest.webmanifest">
  <link rel="apple-touch-icon" href="/icon-192.png">
  <style>
    * { box-sizing: border-box }
    body { margin: 0; background: #f7fbf8; color: #142f25; font: 1rem/1.55 system-ui, sans-serif }
    a { color: inherit }
    a:focus-visible { outline: 2px solid #173f36; outline-offset: 4px }
    header, main, footer { width: min(100% - 2.5rem, 68rem); margin-inline: auto }
    header, footer { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; padding-block: 1.25rem }
    header { justify-content: space-between }
    .brand { display: inline-flex; gap: .5rem; align-items: center; text-decoration: none; font-weight: 650 }
    .brand span { display: grid; place-items: center; width: 2rem; height: 2rem; border-radius: .7rem; color: #fff; background: #176345 }
    .skip { position: absolute; top: .5rem; left: .5rem; transform: translateY(-200%); background: #fff; padding: .75rem }
    .skip:focus { transform: none }
    .sign-in, .start { display: inline-flex; align-items: center; min-height: 2.75rem; padding-inline: 1rem; border-radius: 999px; text-decoration: none; font-weight: 650 }
    .sign-in { border: 1px solid #577e70; font-size: .875rem }
    .start { padding-inline: 1.5rem; min-height: 3rem; background: #176345; color: #fff }
    .hero { display: grid; gap: 2.5rem; padding-block: clamp(2.5rem, 7vw, 5rem); align-items: center }
    h1, h2, p { margin: 0 }
    h1 { font-size: clamp(2.25rem, 6vw, 3.75rem); line-height: 1.08; letter-spacing: -.035em }
    h2 { font-size: 1.2rem; line-height: 1.3 }
    p { color: #375c51; margin-block-start: .5rem }
    .hero p { font-size: 1.125rem; margin-block: 1.25rem }
    .lesson { padding: clamp(1.25rem, 4vw, 1.75rem); border: 1px solid #d3e3da; border-radius: 2rem; background: #fff; box-shadow: 0 14px 32px #103d2e10 }
    ol { list-style: none; padding: 0; margin: .75rem 0 0 }
    li { display: flex; justify-content: space-between; gap: .5rem; padding-block: .75rem }
    li + li, .topics, footer { border-top: 1px solid #bfd0c4 }
    .topics { display: grid; gap: 1.25rem; padding-block: 2.5rem }
    footer { font-size: .875rem }
    @media (min-width: 40rem) { .topics { grid-template-columns: repeat(3, 1fr) } }
    @media (min-width: 58rem) { .hero { grid-template-columns: 1.2fr .8fr } }
  </style>
</head>
<body>
  <a class="skip" href="#noi-dung">Tới nội dung chính</a>
  <header>
    <a class="brand" href="/"><span aria-hidden="true">✦</span>Chinese Compass</a>
    <a class="sign-in" href="/auth/sign-in">Đăng nhập</a>
  </header>
  <main id="noi-dung">
    <section class="hero">
      <div>
        <h1>Học tiếng Trung. Tập nói từ buổi đầu.</h1>
        <p>Lộ trình HSK bằng tiếng Việt, có bài luyện nói, nghe chép và đọc theo audio để bạn thực hành mỗi ngày.</p>
        <a class="start" href="/dashboard">Bắt đầu học</a>
      </div>
      <div class="lesson">
        <h2>Một buổi học</h2>
        <ol role="list">
          <li><span>Nghe và nhắc lại</span><b lang="zh">你好</b></li>
          <li><span>Ghi âm câu trả lời</span><b lang="zh">我会说</b></li>
          <li><span>Ôn lại từ cần nhớ</span><b lang="zh">复习</b></li>
        </ol>
      </div>
    </section>
    <section class="topics" aria-label="Cách học">
      ${topics.map(([heading, copy]) => `<article><h2>${heading}</h2><p>${copy}</p></article>`).join("\n")}
    </section>
  </main>
  <footer>
    <a href="/privacy">Quyền riêng tư</a>
    <a href="/status">Trạng thái dịch vụ</a>
  </footer>
</body>
</html>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
