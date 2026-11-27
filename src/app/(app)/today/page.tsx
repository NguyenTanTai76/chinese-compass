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
  const { state, syncNow, syncing, pendingCount, syncFailed } = useStudyState();
  const [plan, setPlan] = useState<ReturnType<typeof getDayPlan> | null>(null);
  const [activeSkill, setActiveSkill] = useState<Skill | null>(null);
  const [completedSkills, setCompletedSkills] = useState<Set<Skill>>(new Set());
  const [xpEarnedToday, setXpEarnedToday] = useState(0);
  const [streak, setStreak] = useState(state?.streak ?? 0);

  useEffect(() => {
    if (user) {
      const dayPlan = getDayPlan(user.id, state);
      setPlan(dayPlan);
      const done = new Set(dayPlan.tasks.filter(t => t.completed).map(t => t.skill as Skill));
      setCompletedSkills(done);
      setXpEarnedToday(dayPlan.totalXpEarned);
    }
  }, [user, state]);

  const handleStartSkill = (skill: Skill) => {
    setActiveSkill(skill);
    const config = SKILL_CONFIG[skill];
    router.push(config.href);
  };

  const handleMarkComplete = (skill: Skill) => {
    const newCompleted = new Set(completedSkills);
    newCompleted.add(skill);
    setCompletedSkills(newCompleted);
    
    const task = plan?.tasks.find(t => t.skill === skill);
    if (task) {
      setXpEarnedToday(prev => prev + task.xpReward);
      const newPlan = plan ? { ...plan, tasks: plan.tasks.map(t => t.skill === skill ? { ...t, completed: true } : t), totalXpEarned: plan.totalXpEarned + task.xpReward } : plan;
      setPlan(newPlan);
    }
  };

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

  if (!plan) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Đang tải lịch trình hôm nay...</p>
        </div>
      </div>
    );
  }

  const completedCount = plan.tasks.filter(t => t.completed).length;
  const totalCount = plan.tasks.length;
  const progressPercent = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;
  const isAllDone = completedCount === totalCount && totalCount > 0;

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30 px-4 py-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="space-y-2">
          <h1 className="text-3xl font-bold text-primary">Hôm nay</h1>
          <p className="text-muted-foreground">
            {new Date().toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "long" })}
          </p>
        </header>

        <Card className="bg-primary/5 border-primary/20">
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
              const config = SKILL_CONFIG[task.skill as Skill];
              const isCompleted = completedSkills.has(task.skill as Skill);
              return (
                <Card
                  key={task.skill}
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
                        <h3 className="font-semibold truncate">{config.label}</h3>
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
                          onClick={() => handleStartSkill(task.skill as Skill)}
                        >
                          Bắt đầu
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