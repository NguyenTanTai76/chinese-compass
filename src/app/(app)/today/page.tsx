"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Mic, FileText, Book, PenTool, Volume2, Headphones, Zap, Flame, Trophy, Target, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useStudyState } from "@/lib/progress";
import { useAuth } from "@/lib/auth/context";
import { getDayPlan } from "@/lib/plan/generator";
import { loadOnboarding, useWeekPlan } from "@/lib/plan/storage";
import type { Skill } from "@/lib/plan/types";

const SKILL_CONFIG: Record<Skill, { icon: React.ComponentType<{ className?: string }>; label: string; href: string; color: string }> = {
  vocab: { icon: BookOpen, label: "Từ vựng", href: "/vocab?mode=review", color: "text-blue-600" },
  speaking: { icon: Mic, label: "Nói & Shadowing", href: "/speaking", color: "text-green-600" },
  grammar: { icon: FileText, label: "Ngữ pháp", href: "/grammar", color: "text-purple-600" },
  reading: { icon: Book, label: "Đọc hiểu", href: "/reading", color: "text-orange-600" },
  writing: { icon: PenTool, label: "Viết chữ", href: "/writing", color: "text-pink-600" },
  pinyin: { icon: Volume2, label: "Phát âm", href: "/pinyin", color: "text-indigo-600" },
  dictation: { icon: Headphones, label: "Nghe chép", href: "/dictation", color: "text-teal-600" },
  reflex: { icon: Zap, label: "Phản xạ Việt→Trung", href: "/reflex", color: "text-red-600" },
  listening: { icon: Headphones, label: "Nghe hiểu", href: "/dictation", color: "text-cyan-600" },
};

function formatMinutes(mins: number) {
  if (mins < 60) return `${mins} phút`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}p` : `${h}h`;
}

export default function TodayPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { plan: savedPlan } = useWeekPlan();
  const { state, syncNow, syncing, pendingCount, syncFailed } = useStudyState();
  const userId = user?.id;
  const [onboarding, setOnboarding] = useState<{ userId: string; profile: ReturnType<typeof loadOnboarding> }>();
  useEffect(() => {
    if (userId) setOnboarding({ userId, profile: loadOnboarding(userId) });
  }, [userId]);

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <Card className="w-full max-w-md text-center p-8">
          <h1 className="text-2xl font-bold text-primary">Chinese Compass</h1>
          <p className="mt-4 text-muted-foreground">Đăng nhập để xem bài học hôm nay</p>
          <Button className="mt-6 w-full" onClick={() => router.push("/auth/sign-in?callbackUrl=/today")}>
            Đăng nhập
          </Button>
        </Card>
      </div>
    );
  }

  if (onboarding?.userId !== user.id) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Đang tải lịch trình hôm nay...</p>
        </div>
      </div>
    );
  }

  const { profile } = onboarding;
  const plan = getDayPlan(user.id, state, profile || savedPlan ? { ...profile, plan: savedPlan } : undefined);
  const completedCount = plan.tasks.filter(t => t.completed).length;
  const totalCount = plan.tasks.length;
  const progressPercent = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;
  const isAllDone = completedCount === totalCount && totalCount > 0;
  const nextTask = plan.tasks.find(task => !task.completed);
  const xpEarnedToday = plan.totalXpEarned;
  const streak = state.streak;

  return (
    <div className="mx-auto max-w-5xl">
      <div className="space-y-6">
        <header className="relative overflow-hidden rounded-[2rem] bg-[#103d2e] px-6 py-8 text-white sm:px-10 sm:py-11">
          <span aria-hidden className="pointer-events-none absolute -right-2 -bottom-14 hidden select-none hanzi text-[13rem] text-white/10 sm:block">学</span>
          <p className="relative text-sm text-[#b8dccd]">
            {new Date().toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Ho_Chi_Minh" })}
          </p>
          <h1 className="relative mt-2 text-4xl font-bold tracking-tight">Hôm nay</h1>
          {nextTask && <div className="relative mt-5">
            <p className="mb-4 text-[#d8eee4]">{nextTask.title} · {formatMinutes(nextTask.estimatedMinutes)}</p>
            <Link href={nextTask.href} className="inline-flex min-h-12 items-center rounded-xl bg-white px-5 font-semibold text-[#103d2e]">Bắt đầu</Link>
          </div>}
        </header>

        <Card>
          <CardContent className="pt-6">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-3xl font-bold text-primary">{streak}</div>
                <div className="text-xs text-muted-foreground">Ngày liên tiếp</div>
              </div>
              <div className="border-l border-primary/20">
                <div className="text-3xl font-bold text-primary">{xpEarnedToday}</div>
                <div className="text-xs text-muted-foreground">XP hôm nay</div>
              </div>
              <div className="border-l border-primary/20">
                <div className="text-3xl font-bold text-primary">{completedCount}/{totalCount}</div>
                <div className="text-xs text-muted-foreground">Nhiệm vụ hoàn thành</div>
              </div>
            </div>
            <div className="mt-4 h-2 bg-primary/10 rounded-full overflow-hidden">
              <Progress value={progressPercent} className="h-full bg-primary" />
            </div>
            <p className="mt-2 text-sm text-center text-muted-foreground">
              {isAllDone ? "🎉 Hoàn thành tất cả nhiệm vụ hôm nay!" : `Còn ${totalCount - completedCount} nhiệm vụ`}
            </p>
          </CardContent>
        </Card>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Target className="h-5 w-5" />
            Lịch trình cá nhân hóa
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {plan.tasks.map((task) => {
              const config = SKILL_CONFIG[task.skill as Skill] ?? SKILL_CONFIG.grammar;
              const isCompleted = task.completed;
              return (
                <Card
                  key={task.href}
                  className={cn(
                    "relative overflow-hidden transition-all",
                    isCompleted ? "bg-green-50 border-green-200" : "hover:shadow-md"
                  )}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className={cn("p-3 rounded-xl", config.color.replace("text-", "bg-").replace("600", "100"))}>
                        <config.icon className={cn("h-6 w-6", config.color)} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold">{task.title}</h3>
                        <p className="text-sm text-muted-foreground">{task.description}</p>
                        <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatMinutes(task.estimatedMinutes)}
                          </span>
                          <span className="flex items-center gap-1 text-primary">
                            <Trophy className="h-3 w-3" />
                            +{task.xpReward} XP
                          </span>
                        </div>
                      </div>
                      {isCompleted ? (
                        <div className="text-green-600">
                          <svg className="h-8 w-8" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          className={cn("h-auto py-2 px-3", config.color.replace("text-", "border-").replace("600", ""))}
                          onClick={() => router.push(task.href)}
                        >
                          Mở bài
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {isAllDone && (
          <Card className="bg-gradient-to-r from-primary/10 to-primary/5 border-primary/20">
            <CardContent className="pt-6 text-center">
              <div className="text-6xl mb-4">🎉</div>
              <h2 className="text-2xl font-bold text-primary">Hoàn thành xuất sắc!</h2>
              <p className="mt-2 text-muted-foreground">
                Bạn đã hoàn thành tất cả {totalCount} nhiệm vụ hôm nay. Nhận {xpEarnedToday} XP và duy trì streak {streak} ngày!
              </p>
              <div className="mt-6 flex gap-3 justify-center">
                <Button variant="outline" onClick={() => router.push("/dashboard")}>Xem Dashboard</Button>
                <Button onClick={() => router.push("/plan")}>Xem kế hoạch tuần</Button>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="flex gap-2 justify-center text-sm text-muted-foreground">
          {pendingCount > 0 && <span>{pendingCount} thao tác đang chờ đồng bộ</span>}
          {syncFailed && <Button variant="outline" size="sm" onClick={() => void syncNow()}>Thử đồng bộ lại</Button>}
        </div>
      </div>
    </div>
  );
}

import { cn } from "@/lib/utils";
