"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useAuth } from "@/lib/auth/context";
import report from "../../../../../data/p9/coverage.json";

type Decision = "reviewed" | "revise";
type Reviews = Record<string, Decision>;
const fingerprints = new Set(report.sample.map(row => row.fingerprint));

function cleanDecisions(value: unknown): Reviews {
  if (!value || typeof value !== "object") return {};
  return Object.fromEntries(Object.entries(value).filter(([fingerprint, status]) =>
    fingerprints.has(fingerprint) && (status === "reviewed" || status === "revise"))) as Reviews;
}

export default function ContentPage() {
  const { user } = useAuth();
  if (!user || (user.app_metadata.content_admin !== true && user.app_metadata.resource_admin !== true)) {
    return <p className="p-4">Cần quyền quản trị nội dung để mở trang này.</p>;
  }
  return <ContentReview key={user.id} owner={user.id} />;
}

function ContentReview({ owner }: { owner: string }) {
  const storageKey = `cc-content-review:${report.content_version}:${owner}`;
  const [reviews, setReviews] = useState<Reviews>(() => {
    try { return cleanDecisions(JSON.parse(localStorage.getItem(storageKey) ?? "{}")); }
    catch { return {}; }
  });
  const [level, setLevel] = useState(1);
  const [onlyPending, setOnlyPending] = useState(true);
  const [notice, setNotice] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const band = (rank: number) => rank >= 7 ? "7–9" : String(rank);
  const levels = (rank: number) => level === 7 ? rank >= 7 : rank === level;
  const sample = report.sample.filter(row => levels(row.level));
  const rows = sample.filter(row => !onlyPending || !reviews[row.fingerprint]);

  function save(value: Reviews) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(value));
      setReviews(value);
      setNotice("Đã lưu kết quả duyệt trên thiết bị.");
    } catch {
      setNotice("Chưa lưu được kết quả duyệt trên thiết bị.");
    }
  }

  async function importFile(upload: File) {
    try {
      if (upload.size > 256_000) throw new Error();
      const imported = JSON.parse(await upload.text());
      if (imported.content_version !== report.content_version || !imported.reviews) throw new Error();
      save({ ...reviews, ...cleanDecisions(imported.reviews) });
    } catch {
      setNotice("Tệp duyệt không đúng phiên bản hoặc định dạng.");
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ content_version: report.content_version, reviews }, null, 2)],
      { type: "application/json" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `content-review-${report.content_version}.json`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <div className="mx-auto max-w-4xl space-y-4">
    <header>
      <h1 className="text-2xl font-bold text-primary">Duyệt học liệu HSK</h1>
      <p className="text-sm text-muted-foreground">Chuẩn GF0025‑2021 · {report.content_version}</p>
    </header>
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <thead><tr><th className="border-b p-2">HSK</th><th className="border-b p-2">Mục từ có trong app</th>
          <th className="border-b p-2">Từ ngoài cấp</th><th className="border-b p-2">Bài đọc có audio</th><th className="border-b p-2">Nghe chép có audio</th></tr></thead>
        <tbody>{report.metrics.map(row => <tr key={row.level}>
          <th scope="row" className="border-b p-2">{band(row.level)}</th>
          <td className="border-b p-2">{row.covered}/{row.entries}</td>
          <td className="border-b p-2">{row.outsideRate === null ? "—" : `${(row.outsideRate * 100).toFixed(2)}%`}</td>
          <td className="border-b p-2">{row.content.reading.audio}/{row.content.reading.count}</td>
          <td className="border-b p-2">{row.content.dictation.audio}/{row.content.dictation.count}</td>
        </tr>)}</tbody>
      </table>
    </div>
    <section className="space-y-3 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label>Cấp HSK{" "}<select className="rounded border bg-background p-1" value={level} onChange={event => setLevel(Number(event.target.value))}>
          {report.metrics.map(row => <option key={row.level} value={row.level}>{band(row.level)}</option>)}
        </select></label>
        <label><input type="checkbox" checked={onlyPending} onChange={event => setOnlyPending(event.target.checked)} /> Chỉ mẫu chưa xử lý</label>
        <button type="button" className="underline" onClick={download}>Xuất kết quả</button>
        <button type="button" className="underline" onClick={() => file.current?.click()}>Nhập kết quả</button>
        <input type="file" accept=".json,application/json" hidden ref={file} onChange={event => {
          const selected = event.target.files?.[0];
          event.target.value = "";
          if (selected) void importFile(selected);
        }} />
      </div>
      <p className="text-sm">{sample.filter(row => reviews[row.fingerprint]).length}/{sample.length} mẫu đã xử lý</p>
      {notice && <p role="status" className="text-sm">{notice}</p>}
      <ul className="space-y-2">
        {rows.map(row => <li key={row.fingerprint} className="space-y-2 rounded border p-3 text-sm">
          <h2 className="font-semibold">{row.title}</h2>
          <p className="text-muted-foreground">{row.kind} · {row.id} · {row.outside}/{row.total} từ ngoài cấp
            {row.pinyinFlag ? " · Cần đối chiếu pinyin" : ""}{row.duplicate ? " · Trùng mã" : ""}
            {reviews[row.fingerprint] === "reviewed" ? " · Đã duyệt" : reviews[row.fingerprint] === "revise" ? " · Cần sửa" : ""}</p>
          {row.lines.map((line, index) => <p key={index}>{line}</p>)}
          {row.clip && <audio controls preload="none" src={row.clip} aria-label={`Nghe ${row.title}`} />}
          <div className="flex gap-3">
            {row.kind === "reading" && <Link className="underline" href={`/reading?lesson=${encodeURIComponent(row.id)}`}>Mở bài đọc</Link>}
            {row.kind === "dictation" && <Link className="underline" href={`/dictation?lesson=${encodeURIComponent(row.id)}`}>Mở bài nghe</Link>}
            <button type="button" className="underline" onClick={() => save({ ...reviews, [row.fingerprint]: "reviewed" })}>Đánh dấu đã duyệt</button>
            <button type="button" className="underline" onClick={() => save({ ...reviews, [row.fingerprint]: "revise" })}>Đánh dấu cần sửa</button>
          </div>
        </li>)}
      </ul>
    </section>
  </div>;
}
