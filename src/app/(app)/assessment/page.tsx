"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { assessmentTimeline, dayDifference, passedGates, percent } from "@/lib/assessment";
import { downloadCertificate } from "@/lib/assessment-certificate";
import { useStudyState } from "@/lib/progress";

export default function AssessmentPage() {
  const { state } = useStudyState();
  const [now] = useState(() => Date.now());
  const timeline = assessmentTimeline(state.results);
  const elapsed = timeline.baseline ? Math.max(0, dayDifference(timeline.baseline.at, now)) : 0;
  const earned = passedGates(state.results);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const base = timeline.baseline ? percent(timeline.baseline.score, timeline.baseline.total) : null;

  return <div className="mx-auto max-w-3xl space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h1 className="text-2xl font-bold text-primary">Mốc đánh giá</h1>
      <Link className="text-sm underline" href="/hsk-mock">Luyện thi</Link>
    </header>
    <section className="space-y-3 rounded-xl border bg-card p-4">
      <h2 className="font-semibold">So sánh với baseline</h2>
      <p className="text-sm text-muted-foreground">Các mốc dùng cùng đề nghe và đọc. Số ngày được tính từ ngày hoàn thành baseline.</p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {timeline.rows.map(({ day, attempt }) => {
          const score = attempt ? percent(attempt.score, attempt.total) : null;
          const delta = score !== null && base !== null ? score - base : null;
          return <li key={day} className="space-y-1 rounded border p-3 text-sm">
            <h3 className="font-semibold">{day === 0 ? "Baseline" : `Ngày ${day}`}</h3>
            {attempt && score !== null ? <>
              <p>{score}% · {new Date(attempt.at).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</p>
              {day > 0 && delta !== null && <p>{delta >= 0 ? "+" : ""}{delta} điểm phần trăm so với baseline</p>}
            </> : day === 0 || timeline.baseline && elapsed >= day
              ? <Link className="underline" href={`/hsk-mock?milestone=${day}`}>Bắt đầu đánh giá</Link>
              : <p className="text-muted-foreground">{timeline.baseline ? `Còn ${day - elapsed} ngày` : "Đo baseline để xác định ngày mở"}</p>}
          </li>;
        })}
      </ul>
    </section>
    <section className="space-y-3 rounded-xl border bg-card p-4">
      <h2 className="font-semibold">Chứng nhận hoàn thành cấp độ</h2>
      <p className="text-sm text-muted-foreground">Chứng nhận học tập nội bộ mở khi Gate Test đạt từ 80%.</p>
      {!earned.length ? <Link className="text-sm underline" href="/gate-test?level=hsk1">Mở Gate Test HSK 1</Link> : <>
        <label className="grid gap-1 text-sm">Tên trên chứng nhận
          <input className="rounded border bg-background p-2" value={name} maxLength={80} onChange={event => setName(event.target.value)} />
        </label>
        <div className="flex flex-wrap gap-2">{earned.map(([level, row]) => <Button key={level} size="sm" variant="outline"
          onClick={() => {
            setError("");
            void downloadCertificate(name, level, percent(row.score, row.total), row.at)
              .catch(() => setError("Chưa tạo được PDF trên thiết bị này."));
          }}>Tải PDF HSK {level}</Button>)}</div>
        {error && <p role="status" className="text-sm">{error}</p>}
      </>}
    </section>
  </div>;
}
