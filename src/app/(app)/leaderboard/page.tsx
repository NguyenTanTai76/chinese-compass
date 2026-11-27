"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { StudyReminders } from "@/components/study-reminders";
import { useStudyState } from "@/lib/progress";
import { computeBadges } from "@/lib/badges";
import { weeklyStats } from "@/lib/community";

type Ranking = { alias: string | null; rows: { rank: number; alias: string; xp: number; me: boolean }[] };

async function loadRanking(period: string, signal?: AbortSignal): Promise<Ranking> {
  const response = await fetch(`/api/community?period=${period}`, { cache: "no-store", signal });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "Chưa tải được bảng xếp hạng.");
  return data;
}

export default function LeaderboardPage() {
  const { state } = useStudyState();
  const [now] = useState(() => Date.now());
  const [period, setPeriod] = useState("week");
  const [ranking, setRanking] = useState<Ranking>();
  const [alias, setAlias] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const week = weeklyStats(state.results, now);
  const skillResults: Record<string, number> = {};
  for (const row of state.results) skillResults[row.type] = (skillResults[row.type] ?? 0) + 1;
  const badges = computeBadges({ ...state, reviewCount: Object.values(state.reviews).reduce((sum, row) => sum + row.reps, 0),
    skillResults, perfectWeek: week.days >= 7 });

  useEffect(() => {
    const controller = new AbortController();
    void loadRanking(period, controller.signal).then(data => {
      setRanking(data);
      setAlias(data.alias ?? "");
      setMessage("");
    }).catch(error => { if (!controller.signal.aborted) setMessage(error.message); });
    return () => controller.abort();
  }, [period]);

  async function changeMembership(enabled: boolean) {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/community", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled, alias }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Chưa lưu được lựa chọn.");
      const refreshed = await loadRanking(period);
      setRanking(refreshed);
      setAlias(refreshed.alias ?? "");
      setMessage(enabled ? "Đã lưu lựa chọn tham gia." : "Đã rời bảng xếp hạng.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Chưa cập nhật được bảng xếp hạng.");
    } finally { setBusy(false); }
  }

  const challenges = [
    { title: "Học trong 3 ngày", value: week.days, target: 3 },
    { title: "Hoàn thành 10 buổi học", value: week.sessions, target: 10 },
    { title: "Luyện nói 5 buổi", value: week.speaking, target: 5 },
  ];
  return <div className="mx-auto max-w-4xl space-y-5">
    <h1 className="text-2xl font-bold text-primary">Cộng đồng học tập</h1>
    <section className="space-y-3 rounded-xl border bg-card p-4">
      <h2 className="font-semibold">Bảng xếp hạng</h2>
      <p className="text-sm text-muted-foreground">Khi tham gia, tên hiển thị và XP kiếm được từ lúc tham gia sẽ xuất hiện cho người học khác.</p>
      <form className="flex flex-wrap items-end gap-2" onSubmit={event => { event.preventDefault(); void changeMembership(true); }}>
        <label className="grid gap-1 text-sm">Tên hiển thị
          <input className="rounded border bg-background p-2" minLength={2} maxLength={32} required value={alias} onChange={event => setAlias(event.target.value)} />
        </label>
        <Button size="sm" type="submit" disabled={busy || !ranking}>{ranking?.alias ? "Lưu tên" : "Tham gia bảng xếp hạng"}</Button>
        {ranking?.alias && <Button size="sm" type="button" variant="outline" disabled={busy} onClick={() => void changeMembership(false)}>Rời bảng xếp hạng</Button>}
      </form>
      {message && <p role="status" className="text-sm">{message}</p>}
      <label className="text-sm">Khoảng thời gian{" "}
        <select value={period} disabled={busy} className="rounded border bg-background p-1" onChange={event => {
          setRanking(undefined); setPeriod(event.target.value);
        }}><option value="week">Tuần này</option><option value="all">Từ lúc tham gia</option></select>
      </label>
      {ranking && (ranking.rows.length ? <ol className="space-y-2">{ranking.rows.map(row => <li key={row.rank}
        className="flex justify-between rounded border px-3 py-2 text-sm">
        <span>{row.rank}. {row.alias}{row.me ? " (bạn)" : ""}</span><strong>{row.xp.toLocaleString("vi-VN")} XP</strong>
      </li>)}</ol> : <p className="text-sm">Chưa có người tham gia.</p>)}
    </section>
    <section className="space-y-3 rounded-xl border bg-card p-4">
      <h2 className="font-semibold">Thử thách tuần</h2>
      <p className="text-sm text-muted-foreground">Tuần học từ 03:00 thứ Hai theo giờ Việt Nam.</p>
      <ul className="space-y-3">{challenges.map(challenge => <li key={challenge.title} className="space-y-1 text-sm">
        <label className="grid gap-1">{challenge.title} · {Math.min(challenge.value, challenge.target)}/{challenge.target}
          <progress max={challenge.target} value={Math.min(challenge.value, challenge.target)} className="w-full accent-primary" />
        </label>
        {challenge.value >= challenge.target && <span>Đã hoàn thành</span>}
      </li>)}</ul>
    </section>
    <section className="space-y-3 rounded-xl border bg-card p-4">
      <h2 className="font-semibold">Huy hiệu · {badges.filter(badge => badge.earned).length}/{badges.length}</h2>
      <ul className="grid gap-2 sm:grid-cols-2">{badges.map(badge => <li key={badge.id} className="rounded border p-2 text-sm">
        <p><span aria-hidden="true">{badge.icon}</span> <strong>{badge.name}</strong> · {badge.earned ? "Đã nhận" : "Chưa đạt"}</p>
        <p className="text-muted-foreground">{badge.description}</p>
      </li>)}</ul>
    </section>
    <StudyReminders />
  </div>;
}
