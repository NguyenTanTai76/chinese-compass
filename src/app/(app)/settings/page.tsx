"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Download, LogOut, ShieldAlert, Sparkles, User, Wifi, WifiOff, AlertTriangle, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth/context";
import { StudyReminders } from "@/components/study-reminders";
import { loadOnboarding, saveOnboarding } from "@/lib/plan/storage";
import { useStudyState } from "@/lib/progress";
import { levelFromXp } from "@/lib/progress";
import type { Goal, Level, Skill } from "@/lib/plan/types";
import { useTheme } from "next-themes";
import { db } from "@/lib/offline-db";

const STORAGE_PREFIXES = [
  "cc_progress_v2:", "cc_progress_outbox_v2:", "cc_onboarding_v2:",
  "cc_week_plan_v2:", "cc_tutor_threads_v1:", "cc_speech_v1:", "cc_state_v1",
  "cc_voice_diary_v1:", "cc_exam_standard:",
];

type ExamStandard = "hsk2" | "hsk3";

function loadExamStandard(userId: string): ExamStandard {
  if (typeof window === "undefined") return "hsk3";
  const raw = window.localStorage.getItem(`cc_exam_standard:${userId}`);
  return (raw as ExamStandard) ?? "hsk3";
}

function saveExamStandard(userId: string, standard: ExamStandard) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(`cc_exam_standard:${userId}`, standard);
}

function clearAccountData(userId: string) {
  for (const prefix of STORAGE_PREFIXES) {
    for (let i = window.localStorage.length - 1; i >= 0; i--) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(prefix) && key.includes(userId)) {
        window.localStorage.removeItem(key);
      }
    }
  }
}

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { user, signOut, loading: authLoading } = useAuth();
  const userId = user?.id;
  const { state, syncFailed } = useStudyState();
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [notice, setNotice] = useState("");
  const [aiProviders, setAiProviders] = useState<{ name: string; configured: boolean; model?: string }[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [examStandard, setExamStandard] = useState<ExamStandard>(() => loadExamStandard(userId ?? ""));

  useEffect(() => {
    setAiLoading(true);
    fetch("/api/ai/providers")
      .then(res => res.json())
      .then(data => setAiProviders(data.providers ?? []))
      .catch(() => setAiProviders([]))
      .finally(() => setAiLoading(false));
  }, []);

  const level = levelFromXp(state?.xp ?? 0);

  const saved = loadOnboarding(userId ?? "");
  const [goal, setGoal] = useState(saved?.goal ?? "daily");
  const [minutes, setMinutes] = useState(saved?.minutesPerDay ?? 30);
  const [days, setDays] = useState<number[]>(saved?.preferredDays ?? [0, 1, 2, 3, 4, 5, 6]);
  const [skills, setSkills] = useState<Skill[]>(saved?.skills ?? ["vocab", "listening", "speaking"]);

  const toggleDay = useCallback((d: number) => setDays(days.includes(d) ? days.filter(x => x !== d) : [...days, d]), [days]);
  const toggleSkill = useCallback((s: Skill) => setSkills(skills.includes(s) ? skills.filter(x => x !== s) : [...skills, s]), [skills]);

  const handleSave = useCallback(async () => {
    if (!userId) return;
    setSaving(true);
    try {
      const input = {
        level: "beginner" as Level,
        goal,
        minutesPerDay: minutes,
        preferredDays: [...days].sort((a, b) => a - b),
        skills,
        consistency: "regular" as const,
        learningStyle: "balanced" as const,
        targetLevel: "hsk2" as Level,
        startedAt: Date.now(),
      };
      saveOnboarding(userId, input);
      setNotice("Đã lưu cài đặt hồ sơ.");
    } catch {
      setNotice("Chưa lưu được cài đặt.");
    } finally { setSaving(false); }
  }, [userId, goal, minutes, days, skills]);

  const handleExport = useCallback(() => {
    if (!userId) return;
    setExporting(true);
    try {
      const payload = {
        version: 1,
        exportedAt: new Date().toISOString(),
        userId,
        profile: { xp: state?.xp ?? 0, level: level.level, streak: state?.streak ?? 0, cards: state?.cards.length ?? 0 },
        onboarding: loadOnboarding(userId),
        progress: {
          reviews: state?.reviews ?? {},
          results: state?.results ?? [],
          todayXp: state?.todayXp ?? 0,
          todayDate: state?.todayDate ?? "",
        },
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `chinese-compass-du-lieu-ca-nhan-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setNotice("Đã xuất dữ liệu cá nhân ra JSON.");
    } catch {
      setNotice("Chưa xuất được dữ liệu.");
    } finally { setExporting(false); }
  }, [userId, state, level]);

  const handleDelete = async () => {
    if (!userId) return;
    setDeleting(true);
    try {
      const res = await fetch("/api/auth/delete-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: "DELETE_MY_ACCOUNT" }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Không thể xóa tài khoản");
      }
      clearAccountData(userId);
      await db.voiceDiaryAudio.where("userId").equals(userId).delete().catch(() => {});
      window.location.replace("/auth/sign-in");
    } catch (err: unknown) {
      setDeleting(false);
      setNotice(err instanceof Error ? err.message : "Chưa xóa được tài khoản. Vui lòng thử lại.");
    }
  };

  const MINUTES = [10, 20, 30, 45, 60];
  const DAYS = [{ value: 0, label: "CN" }, { value: 1, label: "Thứ 2" }, { value: 2, label: "Thứ 3" }, { value: 3, label: "Thứ 4" }, { value: 4, label: "Thứ 5" }, { value: 5, label: "Thứ 6" }, { value: 6, label: "Thứ 7" }];
  const SKILLS = [
    { value: "listening", label: "Nghe" }, { value: "speaking", label: "Nói" },
    { value: "reading", label: "Đọc" }, { value: "writing", label: "Viết" },
    { value: "grammar", label: "Ngữ pháp" }, { value: "vocab", label: "Từ vựng" },
  ];
  const GOALS = [
    { value: "daily", label: "Giao tiếp hàng ngày" }, { value: "work", label: "Đi làm" },
    { value: "travel", label: "Du lịch" }, { value: "exam", label: "Thi HSK / định kỳ" }, { value: "hsk", label: "Chốt cấp HSK" },
  ];

  if (authLoading || !userId) return <p role="status">Đang tải cài đặt…</p>;

  return (
    <div className="mx-auto max-w-2xl space-y-6 md:p-8">
      <div className="flex items-center gap-2"><User className="h-5 w-5 text-primary" /><h1 className="text-xl font-bold">Cài đặt &amp; tài khoản</h1></div>

      <section className="rounded-xl border border-border bg-card p-5">
        <Label htmlFor="display-theme">Giao diện</Label>
        <select id="display-theme" className="mt-2 block min-h-11 rounded-lg border border-border bg-background px-3"
          value={theme ?? ""} onChange={event => setTheme(event.target.value)}>
          <option value="" disabled>Đang tải tùy chọn</option>
          <option value="light">Sáng</option>
          <option value="dark">Tối</option>
          <option value="system">Theo thiết bị</option>
        </select>
      </section>
      <section className="rounded-xl border border-border bg-card p-5">
        <h2 className="text-sm font-semibold flex items-center gap-2"><Sparkles className="h-4 w-4" />Hồ sơ học tập</h2>
        <p className="text-sm text-muted-foreground">Thông tin này dùng để tạo lịch học và gợi ý bài tập. Chỉ lưu trên thiết bị và tài khoản của bạn.</p>
        <div className="mt-4 grid min-w-0 gap-3 lg:grid-cols-3">
          <div className="min-w-0 rounded-xl border p-3">
            <p className="text-xs text-muted-foreground">Mục tiêu</p>
            <select className="mt-1 w-full rounded border border-border bg-background p-2" value={goal} onChange={e => setGoal(e.target.value as Goal)}>
              {GOALS.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
            </select>
          </div>
          <div className="min-w-0 rounded-xl border p-3">
            <p className="text-xs text-muted-foreground">Phút mỗi ngày</p>
            <div className="mt-1 flex flex-wrap gap-1">{MINUTES.map(m => (
              <Button key={m} variant={minutes === m ? "primary" : "outline"} size="sm" onClick={() => setMinutes(m)}>{m} phút</Button>
            ))}</div>
          </div>
          <div className="min-w-0 rounded-xl border p-3">
            <p className="text-xs text-muted-foreground">Ngày học</p>
            <div className="grid grid-cols-4 gap-1 mt-1">{DAYS.map(d => (
              <Button key={d.value} variant={days.includes(d.value) ? "primary" : "outline"} size="sm" className="min-h-11 px-1" onClick={() => toggleDay(d.value)}>{d.label}</Button>
            ))}</div>
          </div>
        </div>
        <div className="mt-3">
          <p className="text-xs text-muted-foreground">Kỹ năng ưu tiên</p>
          <div className="mt-1 grid grid-cols-2 gap-1 sm:grid-cols-3">{SKILLS.map(s => (
            <label key={s.value} className="flex min-h-11 min-w-0 cursor-pointer items-center gap-2 rounded border p-2 text-sm">
              <input type="checkbox" checked={skills.includes(s.value as Skill)} onChange={() => toggleSkill(s.value as Skill)} className="accent-primary" /> {s.label}
            </label>
          ))}</div>
        </div>
        <div className="mt-4">
          <Button onClick={handleSave} disabled={saving} size="sm">{saving ? "Đang lưu…" : "Lưu hồ sơ"}</Button>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-5">
        <h2 className="text-sm font-semibold flex items-center gap-2"><Download className="h-4 w-4" />Xuất dữ liệu cá nhân</h2>
        <p className="text-sm text-muted-foreground">Tải toàn bộ tiến độ, flashcard, lịch học và hồ sơ của tài khoản này dưới dạng JSON có phiên bản.</p>
        <div className="mt-4">
          <Button onClick={handleExport} disabled={exporting} size="sm">{exporting ? "Đang chuẩn bị…" : "Tải xuống JSON"}</Button>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-5">
        <h2 className="text-sm font-semibold flex items-center gap-2 text-destructive"><ShieldAlert className="h-4 w-4 text-destructive" />Xóa tài khoản</h2>
        <p className="text-sm text-muted-foreground">Hành động này xóa vĩnh viễn tài khoản, tiến độ học, flashcard đã lưu, lịch sử bài làm và cài đặt trên máy chủ (Supabase) và thiết bị này (localStorage), rồi đăng xuất. Dữ liệu của tài khoản khác không bị ảnh hưởng.</p>
        {!confirmDelete ? (
          <div className="mt-4">
            <Button variant="danger" onClick={() => { setConfirmDelete(true); setConfirmText(""); }} disabled={deleting} size="sm">{deleting ? "Đang xử lý…" : "Xóa tài khoản của tôi"}</Button>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <p className="text-sm text-destructive font-medium">Bạn chắc chắn muốn xóa tài khoản và toàn bộ dữ liệu? Hành động này không thể hoàn tác.</p>
            <div className="space-y-2">
              <Label htmlFor="confirmText" className="text-xs font-medium">Gõ <code className="px-1 bg-muted rounded">DELETE_MY_ACCOUNT</code> để xác nhận</Label>
              <Input
                id="confirmText"
                type="text"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="DELETE_MY_ACCOUNT"
                disabled={deleting}
                className="font-mono text-sm"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => { setConfirmDelete(false); setConfirmText(""); }} size="sm" disabled={deleting}>Hủy</Button>
              <Button variant="danger" onClick={handleDelete} disabled={deleting || confirmText !== "DELETE_MY_ACCOUNT"} size="sm">{deleting ? "Đang xử lý…" : "Xác nhận xóa vĩnh viễn"}</Button>
            </div>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-border bg-card p-5">
        <h2 className="text-sm font-semibold flex items-center gap-2">
          {aiLoading ? (<span>Đang kiểm tra…</span>) : aiProviders.some(p => p.configured) ? (<Wifi className="h-4 w-4 text-green-600" />) : (<WifiOff className="h-4 w-4 text-muted-foreground" />)}
          Cấu hình AI Speaking &amp; Tutor
        </h2>
        <p className="text-sm text-muted-foreground">
          AI trả lời và chỉnh lỗi phát âm dùng khóa API bạn tự cấu hình trong biến môi trường (GEMINI_API_KEY / GROQ_API_KEY). Ứng dụng không lưu cài đặt khóa này trong Git.
        </p>
        {aiLoading ? (
          <div className="mt-4 flex gap-4">
            {["Gemini", "Groq"].map(name => (
              <div key={name} className="flex items-center gap-2">
                <span className="animate-pulse rounded-full h-2 w-2 bg-muted" />
                <span className="text-xs text-muted-foreground">{name}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4 space-y-2">
            {aiProviders.map(p => (
              <div key={p.name} className="flex items-center justify-between p-2 rounded border">
                <span className="text-sm">{p.name.charAt(0).toUpperCase() + p.name.slice(1)}</span>
                <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full", p.configured ? "text-green-700 bg-green-100" : "text-amber-700 bg-amber-100")}>
                  {p.configured ? "Đã cấu hình" : "Chưa cấu hình"}
                </span>
              </div>
            ))}
            {!aiProviders.some(p => p.configured) && (
              <p className="mt-2 text-xs text-muted-foreground">
                Chưa có khóa AI nào. Speaking và Tutor vẫn hoạt động ở chế độ cục bộ (mẫu câu cố định, chấm điểm tự tin), không gán kết quả giả.
              </p>
            )}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-border bg-card p-5">
        <h2 className="text-sm font-semibold flex items-center gap-2">
          <Info className="h-4 w-4 text-blue-600" />Chuẩn thi HSK
        </h2>
        <p className="text-sm text-muted-foreground">
          Chọn chuẩn thi để app hiển thị lộ trình, từ vựng, ngữ pháp và đề thi phù hợp.
        </p>
        <div className="mt-4">
          <div className="mb-2 flex flex-wrap gap-2">
            <Button
              variant={examStandard === "hsk3" ? "primary" : "outline"}
              size="sm"
              className="h-auto min-h-11 whitespace-normal"
              onClick={() => { setExamStandard("hsk3"); saveExamStandard(userId ?? "", "hsk3"); }}
            >
              HSK 3.0 (Mặc định) — 9 cấp, 3 giai đoạn
            </Button>
            <Button
              variant={examStandard === "hsk2" ? "primary" : "outline"}
              size="sm"
              className="h-auto min-h-11 whitespace-normal"
              onClick={() => { setExamStandard("hsk2"); saveExamStandard(userId ?? "", "hsk2"); }}
            >
              HSK 2.0 — 6 cấp
            </Button>
          </div>
        </div>
        <div className="mt-3 p-3 rounded-lg bg-amber-50 border border-amber-200 flex gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-700 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-amber-800">
            <strong>Lưu ý quan trọng:</strong> Tình trạng triển khai HSK 3.0 chưa thống nhất giữa các nguồn.
            Có đợt thi thử 31/01/2026 và 20/09/2026; một số nguồn cho biết thi chính thức chuyển sang 3.0 từ ~12/2026 nhưng <strong>chưa xác minh</strong>.
            Hãy <strong>kiểm tra ngày thi + trung tâm thi</strong> để biết bạn thi bản nào.
            <a href="https://www.chinesetest.cn/HSK?lang=en" target="_blank" rel="noopener noreferrer" className="underline ml-1">Xem trang chính thức chinesetest.cn</a>
          </p>
        </div>
      </section>

      <StudyReminders />
      {notice && <p role="status" className="text-sm">{notice}</p>}
      <div className="mt-8">
        <Link href="/dashboard"><Button variant="outline" size="sm"><ArrowRight className="h-4 w-4 mr-2" />Về trang chủ</Button></Link>
        <Link href="/auth/sign-in"><Button variant="outline" size="sm"><LogOut className="h-4 w-4 mr-2" />Đăng xuất</Button></Link>
      </div>
    </div>
  );
}
