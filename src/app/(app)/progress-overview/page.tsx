"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Trophy, Flame, Target, Calendar, TrendingUp, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/lib/auth/context";
import { useStudyState } from "@/lib/progress";
import { calculateProgressOverview, calculateStreakInfo, calculateXPStats, type ProgressOverview, type TimeRange } from "@/lib/progress-model";
import { cn } from "@/lib/utils";
import { read, cacheKey, pendingPrefix, isProgressEvent } from "@/lib/progress";

const RANGES: { value: TimeRange; label: string; short: string }[] = [
  { value: "7d", label: "7 ngày", short: "7N" },
  { value: "30d", label: "30 ngày", short: "30N" },
  { value: "90d", label: "90 ngày", short: "90N" },
  { value: "180d", label: "180 ngày", short: "180N" },
  { value: "365d", label: "365 ngày", short: "365N" },
];

function formatNumber(n: number): string {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
  if (n >= 1000) return (n / 1000).toFixed(1) + "K";
  return String(n);
}

function formatDateKey(dateStr: string): string {
  const date = new Date(dateStr + "T00:00:00Z");
  return date.toLocaleDateString("vi-VN", { weekday: "short", day: "numeric", month: "short" });
}

function getAllEvents(owner: string): import("@/lib/progress-model").ProgressEvent[] {
  try {
    const cache = read(owner);
    const events = new Map([...cache.remote, ...cache.pending].map((event) => [event.id, event]));
    return [...events.values()].filter(isProgressEvent);
  } catch {
    return [];
  }
}

export default function ProgressOverviewPage() {
  const { user, loading: authLoading } = useAuth();
  const { state, userLoaded } = useStudyState();
  const [selectedRange, setSelectedRange] = useState<TimeRange>("30d");
  const [overview, setOverview] = useState<ProgressOverview | null>(null);
  const [streakInfo, setStreakInfo] = useState<ReturnType<typeof calculateStreakInfo> | null>(null);
  const [allEvents, setAllEvents] = useState<import("@/lib/progress-model").ProgressEvent[]>([]);

  useEffect(() => {
    if (!user) return;
    const events = getAllEvents(user.id);
    setAllEvents(events);
    const ov = calculateProgressOverview(events, selectedRange);
    setOverview(ov);
    setStreakInfo(calculateStreakInfo(events));
  }, [user, selectedRange]);

  useEffect(() => {
    if (!allEvents.length) return;
    const ov = calculateProgressOverview(allEvents, selectedRange);
    setOverview(ov);
    setStreakInfo(calculateStreakInfo(allEvents));
  }, [allEvents, selectedRange]);

  if (authLoading || !userLoaded) {
    return (
      <div className="mx-auto max-w-4xl p-4 md:p-8 space-y-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-1/4" />
          <div className="grid gap-4 md:grid-cols-4">
            {[1, 2, 3, 4].map(i => <div key={i} className="h-24 bg-muted rounded" />)}
          </div>
          <div className="h-64 bg-muted rounded" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-4xl p-4 md:p-8 text-center">
        <p className="text-muted-foreground">Vui lòng đăng nhập để xem tiến độ.</p>
      </div>
    );
  }

  const totalXP = state?.xp ?? 0;
  const currentStreak = state?.streak ?? 0;
  const longestStreak = streakInfo?.longest ?? 0;

  return (
    <div className="mx-auto max-w-4xl p-4 md:p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Tiến độ học tập</h1>
          <p className="text-sm text-muted-foreground">Theo dõi XP, streak và thống kê chi tiết theo khoảng thời gian.</p>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-4">
        <div className="flex flex-wrap gap-2">
          {RANGES.map((range) => (
            <Button
              key={range.value}
              variant={selectedRange === range.value ? "primary" : "outline"}
              size="sm"
              onClick={() => setSelectedRange(range.value)}
            >
              {range.short}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Tổng XP</CardTitle>
            <Trophy className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatNumber(totalXP)}</div>
            <p className="text-xs text-muted-foreground">Tất cả thời gian</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">XP trong khoảng</CardTitle>
            <Target className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{overview?.xpStats.total.toLocaleString() ?? 0}</div>
            <p className="text-xs text-muted-foreground">TB {overview?.xpStats.averagePerDay.toLocaleString() ?? 0}/ngày</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Streak hiện tại</CardTitle>
            <Flame className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{currentStreak} ngày</div>
            <p className="text-xs text-muted-foreground">Lần học cuối: {state?.lastStudyDate ? formatDateKey(state.lastStudyDate) : "Chưa"}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Streak cao nhất</CardTitle>
            <Activity className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{longestStreak} ngày</div>
            <p className="text-xs text-muted-foreground">Kỷ lục cá nhân</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              XP theo ngày
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 space-y-2">
              {overview && Object.entries(overview.xpStats.byDay).slice(-30).map(([date, xp]) => (
                <div key={date} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span>{formatDateKey(date)}</span>
                    <span className="font-medium">{xp} XP</span>
                  </div>
                  <Progress value={Math.min(100, (xp / 100) * 100)} className="h-2" />
                </div>
              ))}
              {overview && Object.keys(overview.xpStats.byDay).length === 0 && (
                <p className="text-center text-muted-foreground py-8">Chưa có dữ liệu trong khoảng này</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-4 w-4" />
              XP theo kỹ năng
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {overview && Object.entries(overview.xpStats.bySkill).map(([skill, xp]) => (
                <div key={skill} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="capitalize">{skill}</span>
                    <span className="font-medium">{xp} XP</span>
                  </div>
                  <Progress value={Math.min(100, (xp / Math.max(1, overview.xpStats.total)) * 100)} className="h-2" />
                </div>
              ))}
              {overview && Object.keys(overview.xpStats.bySkill).length === 0 && (
                <p className="text-center text-muted-foreground py-8">Chưa có dữ liệu trong khoảng này</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-4 w-4" />
              Thống kê chi tiết
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between text-sm">
              <span>Từ vựng đã học</span>
              <span className="font-medium">{overview?.cardsLearned ?? 0}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Thẻ đã ôn tập</span>
              <span className="font-medium">{overview?.cardsReviewed ?? 0}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Số lần ôn tập</span>
              <span className="font-medium">{overview?.reviewsCount ?? 0}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Độ chính xác TB</span>
              <span className="font-medium">{overview?.averageAccuracy ?? 0}%</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Số buổi học</span>
              <span className="font-medium">{overview?.xpStats.sessionsCount ?? 0}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Số ngày hoạt động</span>
              <span className="font-medium">{Object.keys(overview?.xpStats.byDay ?? {}).length}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Flame className="h-4 w-4" />
              Streak chi tiết
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between text-sm">
              <span>Streak hiện tại</span>
              <span className="font-medium">{currentStreak} ngày</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Streak cao nhất</span>
              <span className="font-medium">{longestStreak} ngày</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Tổng ngày học</span>
              <span className="font-medium">{streakInfo?.activeDays.length ?? 0}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Ngày học cuối</span>
              <span className="font-medium">{streakInfo?.lastStudyDate ? formatDateKey(streakInfo.lastStudyDate) : "Chưa"}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Lịch hoạt động (30 ngày gần nhất)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-1">
              {(() => {
                const today = new Date();
                const days = [];
                for (let i = 29; i >= 0; i--) {
                  const d = new Date(today);
                  d.setDate(d.getDate() - i);
                  const key = d.toISOString().slice(0, 10);
                  const active = streakInfo?.activeDays.includes(key);
                  days.push(<div key={key} className={cn("aspect-square rounded text-xs flex items-center justify-center", active ? "bg-primary text-primary-foreground" : "bg-muted")}>{d.getDate()}</div>);
                }
                return days;
              })()}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            So sánh các khoảng thời gian
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted-foreground border-b">
                  <th className="pb-2 pr-4">Khoảng</th>
                  <th className="pb-2 pr-4">Tổng XP</th>
                  <th className="pb-2 pr-4">TB/ngày</th>
                  <th className="pb-2 pr-4">Buổi học</th>
                  <th className="pb-2 pr-4">Ngày hoạt động</th>
                  <th className="pb-2 pr-4">Độ chính xác</th>
                  <th className="pb-2 pr-4">Streak</th>
                </tr>
              </thead>
              <tbody>
                {RANGES.map((range) => {
                  const ov = calculateProgressOverview(allEvents, range.value);
                  return (
                    <tr key={range.value} className="border-b last:border-0">
                      <td className="py-2 pr-4 font-medium">{range.label}</td>
                      <td className="py-2 pr-4">{ov.xpStats.total.toLocaleString()}</td>
                      <td className="py-2 pr-4">{ov.xpStats.averagePerDay}</td>
                      <td className="py-2 pr-4">{ov.xpStats.sessionsCount}</td>
                      <td className="py-2 pr-4">{Object.keys(ov.xpStats.byDay).length}</td>
                      <td className="py-2 pr-4">{ov.averageAccuracy}%</td>
                      <td className="py-2 pr-4">{ov.streakInfo.current} / {ov.streakInfo.longest}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}