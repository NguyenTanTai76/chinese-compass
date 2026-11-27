"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, Square, Volume2, RotateCcw, Clock, Trash2, RefreshCw, Upload, Download, BarChart2, AlertCircle, CheckCircle, Globe, HardDrive } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { speakChinese, stopSpeaking } from "@/lib/speech";
import { DIARY_TOPICS, type DiaryEntry } from "@/lib/content/speaking-gym";
import { cn } from "@/lib/utils";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

const DIARY_STORAGE_KEY = "cc_voice_diary_v1";
const SUPABASE_BUCKET = "voice-diary";

type DiaryRecording = {
  id: string;
  topicId: string;
  audioUrl: string;
  durationSec: number;
  createdAt: number;
  supabasePath?: string;
  synced: boolean;
  metrics?: {
    onsetLatency: number;
    toneAccuracy: number;
    charsPerMinute: number;
    fillerCount: number;
    viSegments: number;
  };
};

type WeekComparison = {
  week: number;
  avgOnsetLatency: number;
  avgToneAccuracy: number;
  avgCharsPerMinute: number;
  avgFillerCount: number;
  avgViSegments: number;
  totalRecordings: number;
  totalDuration: number;
};

export default function VoiceDiaryPage() {
  const [activeTab, setActiveTab] = useState("history");
  const [week, setWeek] = useState(1);
  const [recordings, setRecordings] = useState<DiaryRecording[]>([]);
  const [currentTopicId, setCurrentTopicId] = useState<string | null>(null);
  const [step, setStep] = useState<"idle" | "listening" | "result">("idle");
  const [metrics, setMetrics] = useState<DiaryRecording["metrics"] | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState(0);
  const [comparison, setComparison] = useState<WeekComparison[]>([]);

  const topics = DIARY_TOPICS.filter((t) => t.week === week);
  const topic = topics.find((t) => t.id === currentTopicId) ?? topics[0];

  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [seconds, setSeconds] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const playbackRef = useRef<HTMLAudioElement | null>(null);
  const supabaseRef = useRef<ReturnType<typeof createSupabaseBrowserClient> | null>(null);

  useEffect(() => {
    supabaseRef.current = createSupabaseBrowserClient();
  }, []);

  const loadRecordings = useCallback((): DiaryRecording[] => {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem(DIARY_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as DiaryRecording[]) : [];
    } catch {
      return [];
    }
  }, []);

  const saveRecordings = useCallback((list: DiaryRecording[]) => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(DIARY_STORAGE_KEY, JSON.stringify(list));
    } catch {
      // ignore quota
    }
  }, []);

  useEffect(() => {
    const loaded = loadRecordings();
    setRecordings(loaded);
    calculateComparison(loaded);
  }, [loadRecordings, week]);

  useEffect(() => {
    if (!topic) return;
    setCurrentTopicId(topic.id);
    const existing = recordings.find((r) => r.topicId === topic.id);
    if (!existing) setStep("idle");
  }, [topic, recordings]);

  const calculateComparison = useCallback((recs: DiaryRecording[]) => {
    const weeks = [1, 2, 3, 4];
    const comp: WeekComparison[] = weeks.map((w) => {
      const weekRecs = recs.filter((r) => {
        const t = DIARY_TOPICS.find((d) => d.id === r.topicId);
        return t?.week === w && r.metrics;
      });
      if (weekRecs.length === 0) {
        return {
          week: w,
          avgOnsetLatency: 0,
          avgToneAccuracy: 0,
          avgCharsPerMinute: 0,
          avgFillerCount: 0,
          avgViSegments: 0,
          totalRecordings: 0,
          totalDuration: 0,
        };
      }
      const sum = weekRecs.reduce(
        (acc, r) => ({
          onsetLatency: acc.onsetLatency + (r.metrics?.onsetLatency ?? 0),
          toneAccuracy: acc.toneAccuracy + (r.metrics?.toneAccuracy ?? 0),
          charsPerMinute: acc.charsPerMinute + (r.metrics?.charsPerMinute ?? 0),
          fillerCount: acc.fillerCount + (r.metrics?.fillerCount ?? 0),
          viSegments: acc.viSegments + (r.metrics?.viSegments ?? 0),
          duration: acc.duration + r.durationSec,
        }),
        { onsetLatency: 0, toneAccuracy: 0, charsPerMinute: 0, fillerCount: 0, viSegments: 0, duration: 0 },
      );
      return {
        week: w,
        avgOnsetLatency: Math.round(sum.onsetLatency / weekRecs.length),
        avgToneAccuracy: Math.round(sum.toneAccuracy / weekRecs.length),
        avgCharsPerMinute: Math.round(sum.charsPerMinute / weekRecs.length),
        avgFillerCount: Math.round(sum.fillerCount / weekRecs.length),
        avgViSegments: Math.round(sum.viSegments / weekRecs.length),
        totalRecordings: weekRecs.length,
        totalDuration: sum.duration,
      };
    });
    setComparison(comp);
  }, []);

  const uploadToSupabase = useCallback(async (rec: DiaryRecording, userId: string) => {
    if (!supabaseRef.current) return null;
    try {
      const response = await fetch(rec.audioUrl);
      if (!response.ok) return null;
      const blob = await response.blob();
      const fileName = `${rec.id}.webm`;
      const path = `${userId}/${rec.topicId}/${fileName}`;
      
      const { error } = await supabaseRef.current.storage
        .from(SUPABASE_BUCKET)
        .upload(path, blob, { upsert: true, contentType: "audio/webm" });
      
      if (error) throw error;
      
      const { data } = supabaseRef.current.storage
        .from(SUPABASE_BUCKET)
        .getPublicUrl(path);
      
      return { path, publicUrl: data.publicUrl };
    } catch (err) {
      console.error("Supabase upload failed:", err);
      return null;
    }
  }, []);

  const syncToSupabase = useCallback(async () => {
    if (!supabaseRef.current) {
      toast.error("Supabase client not initialized");
      return;
    }
    setIsSyncing(true);
    setSyncProgress(0);
    
    const { data: { user } } = await supabaseRef.current.auth.getUser();
    if (!user) {
      setIsSyncing(false);
      toast.error("Hãy đăng nhập để đồng bộ bản ghi.");
      return;
    }
    const unsynced = recordings.filter((r) => !r.synced);
    let successCount = 0;
    
    for (let i = 0; i < unsynced.length; i++) {
      const rec = unsynced[i];
      const uploaded = await uploadToSupabase(rec, user.id);
      if (uploaded) {
        setRecordings((prev) => {
          const next = prev.map((r) => r.id === rec.id
            ? { ...r, supabasePath: uploaded.path, synced: true, audioUrl: uploaded.publicUrl }
            : r);
          saveRecordings(next);
          return next;
        });
        successCount++;
      }
      setSyncProgress(Math.round(((i + 1) / unsynced.length) * 100));
    }
    
    setIsSyncing(false);
    const message = `Đồng bộ ${successCount}/${unsynced.length} bản ghi.`;
    if (successCount === unsynced.length) toast.success(message);
    else toast.error(message);
  }, [recordings, saveRecordings, uploadToSupabase]);

  const startRecording = useCallback(async () => {
    stopSpeaking();
    setStep("listening");
    setSeconds(0);
    setMetrics(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      const recorder = new MediaRecorder(stream, {
        mimeType: "audio/webm;codecs=opus",
      });
      setMediaRecorder(recorder);
      const chunks: Blob[] = [];
      const startedAt = Date.now();
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (timerRef.current) clearInterval(timerRef.current);
        const blob = new Blob(chunks, { type: "audio/webm" });
        if (blob.size === 0) {
          setStep("idle");
          return;
        }
        const url = URL.createObjectURL(blob);
        const rec: DiaryRecording = {
          id: crypto.randomUUID(),
          topicId: topic!.id,
          audioUrl: url,
          durationSec: Math.round((Date.now() - startedAt) / 1000),
          createdAt: Date.now(),
          synced: false,
        };
        setRecordings((prev) => {
          const next = prev.filter((r) => r.topicId !== topic!.id);
          next.push(rec);
          saveRecordings(next);
          calculateComparison(next);
          return next;
        });
        setStep("result");
      };
      recorder.start();
      setSeconds(0);
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
    } catch {
      toast.error("Không truy cập được micro.");
      setStep("idle");
    }
  }, [topic, saveRecordings, calculateComparison]);

  const stopRecording = useCallback(() => {
    if (mediaRecorder && mediaRecorder.state !== "inactive") {
      mediaRecorder.stop();
    }
    setStep("idle");
  }, [mediaRecorder]);

  const deleteRecording = useCallback(async (id: string) => {
    const rec = recordings.find((r) => r.id === id);
    if (rec) {
      if (rec.synced && rec.supabasePath && supabaseRef.current) {
        const { data, error } = await supabaseRef.current.storage.from(SUPABASE_BUCKET).remove([rec.supabasePath]);
        if (error || !data?.length) {
          toast.error("Chưa xoá được bản ghi trên máy chủ.");
          return;
        }
      }
      URL.revokeObjectURL(rec.audioUrl);
    }
    setRecordings((prev) => {
      const next = prev.filter((r) => r.id !== id);
      saveRecordings(next);
      calculateComparison(next);
      return next;
    });
    toast.success("Đã xoá bản ghi.");
  }, [recordings, saveRecordings, calculateComparison]);

  const playRecording = (url: string) => {
    if (playbackRef.current) {
      playbackRef.current.pause();
      URL.revokeObjectURL(playbackRef.current.src!);
    }
    const audio = new Audio(url);
    playbackRef.current = audio;
    audio.play().catch(() => {});
  };

  const isRecording = mediaRecorder?.state === "recording";

  const week1 = comparison.find((c) => c.week === 1);
  const currentWeek = comparison.find((c) => c.week === week);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-1 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-primary">Voice Diary & Mirror</h1>
          <p className="text-sm text-muted-foreground">
            Ghi 4 bản × 60s mỗi tuần; so sánh tuần 1 vs hiện tại. Đồng bộ lên Supabase.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={syncToSupabase} disabled={isSyncing || step === "listening" || recordings.every(r => r.synced)}>
            {isSyncing ? (
              <>
                <Skeleton className="h-4 w-4 animate-pulse" /> Đang sync...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4 mr-1" /> Sync lên Supabase
              </>
            )}
          </Button>
        </div>
      </header>

      {isSyncing && (
        <div className="rounded-lg border border-primary/30 bg-primary/5 p-3">
          <div className="flex items-center gap-2 mb-2">
            <Upload className="h-4 w-4 animate-spin" />
            <span className="text-sm font-medium">Đang đồng bộ lên Supabase Storage...</span>
          </div>
          <Progress value={syncProgress} className="h-2" />
          <p className="text-xs text-muted-foreground mt-1">{syncProgress}% hoàn tất</p>
        </div>
      )}

      <div className="flex gap-2 items-center flex-wrap">
        <label className="text-xs text-muted-foreground">Tuần</label>
        {[1, 2, 3, 4].map((w) => (
          <Button
            key={w}
            variant={week === w ? "primary" : "outline"}
            size="sm"
            onClick={() => {
              setWeek(w);
              setCurrentTopicId(null);
              setStep("idle");
              setMetrics(null);
            }}
          >
            {w}
          </Button>
        ))}
      </div>

      {topic && (
        <Card className="rounded-2xl border border-border p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-semibold">{topic.topicVi}</h2>
              <p className="text-xs text-muted-foreground">
                Giới hạn {topic.seconds} giây · Tuần {topic.week}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setCurrentTopicId(null);
                setStep("idle");
                setMetrics(null);
              }}
            >
              Chọn chủ đề khác
            </Button>
          </div>

          <div className="flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={step === "listening" ? stopRecording : startRecording}
              disabled={isSyncing || (step === "listening" && !mediaRecorder)}
              className={cn(
                "relative flex h-20 w-20 items-center justify-center rounded-full text-white shadow-lg transition-all",
                step === "listening"
                  ? "bg-red-600 hover:bg-red-700 animate-pulse"
                  : "bg-primary hover:bg-primary/90",
              )}
              aria-label={step === "listening" ? "Dừng ghi âm" : "Bắt đầu ghi âm"}
            >
              {step === "listening" ? (
                <Square className="h-10 w-10" />
              ) : (
                <Mic className="h-12 w-12" />
              )}
            </button>
            <p className="text-sm text-muted-foreground">
              {step === "listening"
                ? `Đang ghi âm… ${seconds}s / ${topic.seconds}s`
                : seconds > 0
                ? `Đã ghi ${seconds}s`
                : "Bấm micro rồi nói về chủ đề trên"}
            </p>
            {seconds >= topic.seconds && (
              <p className="text-xs text-emerald-600">Đã đạt thời gian mục tiêu.</p>
            )}
          </div>

          {step === "result" && metrics && (
            <div className="mt-4 grid grid-cols-3 gap-3 text-xs">
              <div className="rounded-lg border border-border bg-card p-3">
                <p className="text-muted-foreground">Độ trễ</p>
                <p className="font-semibold text-foreground">{metrics.onsetLatency}ms</p>
              </div>
              <div className="rounded-lg border border-border bg-card p-3">
                <p className="text-muted-foreground">Thanh điệu</p>
                <p className="font-semibold text-foreground">{Math.round(metrics.toneAccuracy)}%</p>
              </div>
              <div className="rounded-lg border border-border bg-card p-3">
                <p className="text-muted-foreground">Tốc độ</p>
                <p className="font-semibold text-foreground">{metrics.charsPerMinute} z/phút</p>
              </div>
              <div className="rounded-lg border border-border bg-card p-3 col-span-3">
                <p className="text-muted-foreground">Filler: {metrics.fillerCount} · vi_segments: {metrics.viSegments}</p>
              </div>
            </div>
          )}
        </Card>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="history">
            <HardDrive className="h-4 w-4 mr-1" /> Lịch sử (Local)
          </TabsTrigger>
          <TabsTrigger value="comparison">
            <BarChart2 className="h-4 w-4 mr-1" /> So sánh tuần 1 vs hiện tại
          </TabsTrigger>
        </TabsList>

        <TabsContent value="history" className="mt-4">
          <div className="rounded-xl border border-border bg-card p-4">
            <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <HardDrive className="h-4 w-4" /> Lịch sử bản ghi (localStorage)
            </h3>
            {recordings.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                Chưa có bản ghi nào. Hãy ghi một chủ đề để bắt đầu.
              </p>
            ) : (
              <div className="space-y-2">
                {recordings
                  .filter((r) => r.topicId)
                  .sort((a, b) => b.createdAt - a.createdAt)
                  .map((rec) => {
                    const t = DIARY_TOPICS.find((d) => d.id === rec.topicId);
                    return (
                      <div
                        key={rec.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
                      >
                        <div className="flex-1 min-w-0 flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                            {rec.synced ? (
                              <CheckCircle className="h-4 w-4 text-emerald-500" />
                            ) : (
                              <AlertCircle className="h-4 w-4 text-amber-500" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">
                              {t ? t.topicVi : rec.topicId}
                            </p>
                            <p className="text-xs text-muted-foreground flex items-center gap-2">
                              <span>{rec.durationSec}s</span>
                              <span>·</span>
                              <span>{new Date(rec.createdAt).toLocaleString("vi-VN")}</span>
                              {rec.synced && <span className="text-emerald-500">· Synced</span>}
                              {!rec.synced && <span className="text-amber-500">· Local only</span>}
                            </p>
                            {rec.metrics && (
                              <p className="text-[10px] text-muted-foreground mt-1">
                                Độ trễ: {rec.metrics.onsetLatency}ms | Thanh điệu: {Math.round(rec.metrics.toneAccuracy)}% | Tốc độ: {rec.metrics.charsPerMinute} z/phút | Filler: {rec.metrics.fillerCount} | vi_seg: {rec.metrics.viSegments}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => playRecording(rec.audioUrl)}
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            aria-label="Xóa bản ghi"
                            onClick={() => deleteRecording(rec.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="comparison" className="mt-4">
          <div className="rounded-xl border border-border bg-card p-4">
            <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <BarChart2 className="h-4 w-4" /> So sánh Tuần 1 vs Tuần {week}
            </h3>
            {week1 && currentWeek && week1.totalRecordings > 0 && currentWeek.totalRecordings > 0 ? (
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    { label: "Độ trễ (ms)", key: "avgOnsetLatency", unit: "ms", lowerBetter: true },
                    { label: "Thanh điệu (%)", key: "avgToneAccuracy", unit: "%", lowerBetter: false },
                    { label: "Tốc độ (z/phút)", key: "avgCharsPerMinute", unit: "z/phút", lowerBetter: false },
                    { label: "Filler count", key: "avgFillerCount", unit: "", lowerBetter: true },
                    { label: "vi_segments", key: "avgViSegments", unit: "", lowerBetter: true },
                  ].map((metric) => {
                    const week1Val = week1[metric.key as keyof WeekComparison] as number;
                    const currentVal = currentWeek[metric.key as keyof WeekComparison] as number;
                    const diff = currentVal - week1Val;
                    const isBetter = metric.lowerBetter ? diff < 0 : diff > 0;
                    const pct = week1Val > 0 ? Math.round((diff / week1Val) * 100) : 0;
                    return (
                      <div key={metric.key} className="p-4 bg-muted/50 rounded-xl border">
                        <p className="text-xs text-muted-foreground">{metric.label}</p>
                        <div className="flex items-baseline gap-2 mt-1">
                          <span className="text-2xl font-bold text-foreground">{currentVal}</span>
                          <span className="text-xs text-muted-foreground">{metric.unit}</span>
                        </div>
                        <div className="flex items-center gap-1 mt-2">
                          <span className={cn(
                            "text-xs font-medium",
                            isBetter ? "text-emerald-600" : "text-red-600"
                          )}>
                            {isBetter ? "▼" : "▲"} {Math.abs(pct)}%
                          </span>
                          <span className="text-xs text-muted-foreground">vs tuần 1 ({week1Val})</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
                  <p className="text-xs text-primary font-medium">Tuần 1: {week1.totalRecordings} bản ghi · {week1.totalDuration}s</p>
                  <p className="text-xs text-primary font-medium">Tuần {week}: {currentWeek.totalRecordings} bản ghi · {currentWeek.totalDuration}s</p>
                  <p className="text-xs text-muted-foreground mt-1">Mục tiêu: Độ trễ giảm, thanh điệu/tốc độ tăng, filler & vi_segments giảm.</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">
                Cần có bản ghi cả tuần 1 và tuần {week} để so sánh.
                <br />
                Hãy hoàn thành ghi âm cho các chủ đề trong tuần 1 và tuần hiện tại.
              </p>
            )}
          </div>
        </TabsContent>
      </Tabs>

      <div className="rounded-xl border border-border bg-card p-4 text-sm">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <p className="font-semibold text-foreground mb-2 flex items-center gap-1">
              <Globe className="h-4 w-4" /> Lưu trữ & Đồng bộ
            </p>
            <ul className="text-muted-foreground space-y-1 list-disc pl-5 text-xs">
              <li>Local: localStorage (offline-first, không giới hạn)</li>
              <li>Cloud: Supabase Storage bucket "voice-diary" (cần sync)</li>
              <li>Mỗi bản ghi: topicId/id.webm</li>
              <li>Synced = true khi upload thành công</li>
            </ul>
          </div>
          <div>
            <p className="font-semibold text-foreground mb-2 flex items-center gap-1">
              <BarChart2 className="h-4 w-4" /> Chỉ số theo dõi
            </p>
            <ul className="text-muted-foreground space-y-1 list-disc pl-5 text-xs">
              <li>onsetLatency: ms từ bấm micro đến tiếng đầu</li>
              <li>toneAccuracy: % thanh điệu chuẩn</li>
              <li>charsPerMinute: ký tự tiếng Trung/phút</li>
              <li>fillerCount: từ đệm (嗯、这个、那个…)</li>
              <li>viSegments: đoạn tiếng Việt phát hiện (càng ít càng tốt)</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
