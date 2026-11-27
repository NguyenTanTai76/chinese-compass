"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Lightbulb,
  Clock,
  Mic,
  Play,
  RotateCcw,
  ChevronRight,
  Square,
  Volume2,
  XCircle,
  User,
  MessageSquare,
  RefreshCw,
  Search,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSpeechMetrics } from "@/lib/pronunciation/useSpeechMetrics";
import { speakChinese, stopSpeaking } from "@/lib/speech";
import { logSession } from "@/lib/progress";
import {
  latencyBucket,
  latencyLabel,
  gradeReflex,
  xpForReflexGrade,
  type ReflexGrade,
} from "@/lib/speaking-gym";
import {
  loadReflexCard,
  reviewReflexCard,
  saveReflexCard,
} from "@/lib/speaking-gym-fsrs";
import {
  REFLEX_PROMPTS,
  REFLEX_VOICES,
  reflexPromptsByLevel,
  type ReflexPrompt,
  type ReflexType,
} from "@/lib/content/speaking-gym";
import { cn } from "@/lib/utils";

const MAX_LIFELINE = 3;

type Step = "idle" | "listening" | "result";

const TYPE_CONFIG: Record<ReflexType, { label: string; icon: React.ReactNode; color: string; description: string }> = {
  question: { label: "Hỏi–đáp", icon: <MessageSquare className="h-4 w-4" />, color: "bg-blue-100 text-blue-700", description: "Trả lời câu hỏi cá nhân" },
  situation: { label: "Tình huống", icon: <User className="h-4 w-4" />, color: "bg-emerald-100 text-emerald-700", description: "Phản ứng tình huống thực tế" },
  continue: { label: "Nói tiếp", icon: <Play className="h-4 w-4" />, color: "bg-purple-100 text-purple-700", description: "Nói ≥ 3 câu liên tục về chủ đề" },
  rephrase: { label: "Nói cách khác", icon: <RefreshCw className="h-4 w-4" />, color: "bg-amber-100 text-amber-700", description: "Diễn đạt lại ý với từ/cấu trúc khác" },
  circumlocution: { label: "Nói vòng", icon: <Search className="h-4 w-4" />, color: "bg-rose-100 text-rose-700", description: "Quên từ → giải thích bằng từ đã biết" },
};

export default function ReflexPage() {
  const [level, setLevel] = useState<"Mới bắt đầu" | "HSK 1" | "HSK 2" | "HSK 3">("Mới bắt đầu");
  const [showPinyin, setShowPinyin] = useState(false);
  const [showVi, setShowVi] = useState(false);
  const [lifelineUsed, setLifelineUsed] = useState(0);
  const [step, setStep] = useState<Step>("idle");
  const [grade, setGrade] = useState<ReflexGrade | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [metrics, setMetrics] = useState<{
    onsetLatency: number;
    toneAccuracy: number;
    charsPerMinute: number;
  } | null>(null);
  const [voiceIndex, setVoiceIndex] = useState(0);
  const [showTypeInfo, setShowTypeInfo] = useState(false);

  const prompts = reflexPromptsByLevel(level);
  const prompt = prompts[currentIndex];
  const card = loadReflexCard(prompt?.id ?? "");
  const isDue = !card || card.due.getTime() <= Date.now();
  const typeConfig = prompt ? TYPE_CONFIG[prompt.type] : null;

  const speech = useSpeechMetrics({
    targetPinyin: prompt?.promptPinyin,
    onResult: (result) => {
      setMetrics({
        onsetLatency: result.metrics.onsetLatency,
        toneAccuracy: result.metrics.toneAccuracy,
        charsPerMinute: result.metrics.charsPerMinute,
      });
      setStep("result");
    },
  });

  const stopRecording = useCallback(async () => {
    speech.stopRecording();
  }, [speech]);

  const startRecording = useCallback(async () => {
    stopSpeaking();
    setGrade(null);
    setShowVi(false);
    setMetrics(null);
    setStep("listening");
    await speech.startRecording();
  }, [speech]);

  const handleGrade = useCallback(
    (g: ReflexGrade) => {
      if (!prompt) return;
      const usedLifeline = showVi;
      const finalGrade = gradeReflex(
        metrics?.onsetLatency ?? 0,
        g,
        usedLifeline,
      );
      setGrade(finalGrade);

      // Lưu FSRS
      const { card: updatedCard, intervalDays } = reviewReflexCard(
        prompt.id,
        finalGrade,
      );
      saveReflexCard(prompt.id, updatedCard);

      // XP + session
      const xp = xpForReflexGrade(finalGrade);
      logSession({ type: "reflex", score: xp, total: 1 }, xp);

      toast.success(
        `Đã lưu: ${latencyLabel(finalGrade)} — ôn lại sau ${intervalDays} ngày`,
      );
    },
    [prompt, metrics?.onsetLatency, showVi],
  );

  const nextPrompt = useCallback(() => {
    stopSpeaking();
    setStep("idle");
    setGrade(null);
    setShowVi(false);
    setMetrics(null);
    setVoiceIndex((prev) => (prev + 1) % REFLEX_VOICES.length);
    setCurrentIndex((i) => (i + 1) % prompts.length);
  }, [prompts.length]);

  const retry = useCallback(() => {
    stopSpeaking();
    setStep("idle");
    setGrade(null);
    setShowVi(false);
    setMetrics(null);
  }, []);

  const toggleLifeline = useCallback(() => {
    if (lifelineUsed >= MAX_LIFELINE) {
      toast.info("Đã dùng hết pheo cứu sinh trong phiên này.");
      return;
    }
    setShowVi(true);
    setLifelineUsed((prev) => prev + 1);
  }, [lifelineUsed]);

  const speakPrompt = useCallback(async () => {
    if (!prompt) return;
    const voice = REFLEX_VOICES[voiceIndex];
    await speakChinese(prompt.promptZh, 0.9, voice);
  }, [prompt, voiceIndex]);

  useEffect(() => {
    if (speech.error) toast.error(speech.error);
  }, [speech.error]);

  useEffect(() => {
    if (step === "idle" && prompt) {
      speakPrompt();
    }
  }, [step, prompt, speakPrompt]);

  if (!prompt) return null;

  const isRecording = speech.state === "listening" || speech.state === "speaking";
  const gradeColor =
    grade === "easy" ? "border-emerald-200 bg-emerald-50 text-emerald-700"
    : grade === "good" ? "border-amber-200 bg-amber-50 text-amber-700"
    : grade === "hard" ? "border-orange-200 bg-orange-50 text-orange-700"
    : "border-border bg-card text-muted-foreground";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-1 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-primary">Phản xạ giao tiếp</h1>
          <p className="text-sm text-muted-foreground">
            Nghe / hình / tình huống tiếng Trung → nói ngay. Không dịch Việt
            trừ khi bấm pheo cứu sinh.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowPinyin((p) => !p)}>
            {showPinyin ? "Ẩn pinyin" : "Pinyin"}
          </Button>
          <Button
            variant={showVi ? "secondary" : "outline"}
            size="sm"
            onClick={toggleLifeline}
            disabled={lifelineUsed >= MAX_LIFELINE}
          >
            {showVi ? "Ẩn nghĩa Việt" : `Pheo cứu sinh (${lifelineUsed}/${MAX_LIFELINE})`}
          </Button>
        </div>
      </header>

      <div className="grid gap-2 sm:grid-cols-4">
        <Card className="p-3">
          <p className="text-xs text-muted-foreground">Trình độ</p>
          <p className="text-sm font-semibold">{level}</p>
        </Card>
        <Card className="p-3">
          <p className="text-xs text-muted-foreground">Câu</p>
          <p className="text-sm font-semibold">
            {currentIndex + 1} / {prompts.length}
          </p>
        </Card>
        <Card className="p-3">
          <p className="text-xs text-muted-foreground">Cần ôn</p>
          <p className="text-sm font-semibold">{isDue ? "Có" : "Chưa"}</p>
        </Card>
        <Card className="p-3">
          <p className="text-xs text-muted-foreground">Giọng mẫu</p>
          <p className="text-sm font-semibold capitalize">{REFLEX_VOICES[voiceIndex]}</p>
        </Card>
      </div>

      <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          {typeConfig && (
            <div className="flex items-center gap-2" onClick={() => setShowTypeInfo(!showTypeInfo)}>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${typeConfig.color} flex items-center gap-1`}>
                {typeConfig.icon} {typeConfig.label}
              </span>
              <Lightbulb className="h-3 w-3 opacity-50" />
            </div>
          )}
          <span>{prompt.level}</span>
        </div>

        {showTypeInfo && typeConfig && (
          <div className="my-2 p-3 bg-primary/5 border border-primary/20 rounded-lg text-sm text-primary">
            <p className="font-medium">{typeConfig.label}: {typeConfig.description}</p>
            <p className="text-xs my-1 opacity-80">{prompt.instructionVi}</p>
          </div>
        )}

        <div className="my-6 text-center">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Nói câu này bằng tiếng Trung</p>
          <h2 className="my-2 text-3xl font-semibold text-foreground hanzi leading-none">{prompt.promptZh}</h2>
          {showPinyin && prompt.promptPinyin && <p className="my-2 text-sm text-primary">{prompt.promptPinyin}</p>}
          {showVi && <p className="my-2 text-xs text-muted-foreground">{prompt.promptVi}</p>}
        </div>

        {!showTypeInfo && <div className="my-4 text-sm text-muted-foreground text-center">{prompt.instructionVi}</div>}

        <div className="my-8 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={startRecording}
            disabled={speech.state === "processing" || isRecording}
            className={cn(
              "relative flex h-24 w-24 items-center justify-center rounded-full text-white shadow-lg transition-all",
              isRecording ? "bg-red-600 hover:bg-red-700 animate-pulse" : "bg-primary hover:bg-primary/90",
              speech.state === "processing" && "opacity-70",
            )}
            aria-label={isRecording ? "Dừng ghi âm" : "Bắt đầu ghi âm"}
          >
            {speech.state === "processing" ? (
              <Skeleton className="h-10 w-10" />
            ) : isRecording ? (
              <Square className="h-10 w-10" />
            ) : (
              <Mic className="h-12 w-12" />
            )}
          </button>
          <p className="text-sm text-muted-foreground">
            {speech.state === "processing" ? "Đang phân tích..." : isRecording ? "Đang ghi âm… nói ngay" : "Bấm micro rồi nói ngay, bấm lần nữa để dừng"}
          </p>
          {speech.error && <p className="text-sm text-red-600">{speech.error}</p>}
        </div>

        {metrics && (
          <div className="mt-6 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg border border-border bg-muted/50 p-3">
              <p className="text-muted-foreground">Độ trễ phản xạ</p>
              <p className="font-semibold text-foreground">{metrics.onsetLatency}ms</p>
              <p className="text-[10px] text-muted-foreground">{latencyLabel(latencyBucket(metrics.onsetLatency))}</p>
            </div>
            <div className="rounded-lg border border-border bg-muted/50 p-3">
              <p className="text-muted-foreground">Độ chính xác thanh điệu</p>
              <p className="font-semibold text-foreground">{Math.round(metrics.toneAccuracy)}%</p>
            </div>
          </div>
        )}
      </section>

      {step === "result" && grade && prompt && (
        <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold">Kết quả tự chấm</h3>
            <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${gradeColor}`}>{latencyLabel(grade)}</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-3 mb-4 text-center">
            <div className="rounded-lg border border-border p-3">
              <p className="text-xs text-muted-foreground">Gợi ý mẫu</p>
              <p className="hanzi text-sm font-medium">{prompt.sampleZh}</p>
              <p className="text-xs text-primary">{prompt.samplePinyin}</p>
            </div>
            <div className="rounded-lg border border-border p-3">
              <p className="text-xs text-muted-foreground">Nghĩa Việt</p>
              <p className="text-sm text-foreground">{prompt.sampleVi}</p>
            </div>
            <div className="rounded-lg border border-border p-3">
              <p className="text-xs text-muted-foreground">XP</p>
              <p className="text-lg font-bold text-primary">{xpForReflexGrade(grade)}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={retry}>
              <RotateCcw className="h-4 w-4" /> Nói lại
            </Button>
            <Button onClick={nextPrompt}>Câu tiếp <ChevronRight className="h-4 w-4" /></Button>
            <Button variant="ghost" size="icon" onClick={speakPrompt}>
              <Volume2 className="h-4 w-4" />
            </Button>
          </div>
        </section>
      )}

      {!step && !grade && (
        <div className="flex justify-center">
          <Button variant="ghost" size="sm" onClick={nextPrompt}>Bỏ qua câu này <ChevronRight className="h-4 w-4" /></Button>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card p-4 text-sm">
        <p className="font-semibold text-foreground mb-2">5 loại bài tập phản xạ</p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {Object.entries(TYPE_CONFIG).map(([key, config]) => (
            <div key={key} className={`p-3 rounded-lg border ${config.color}/20`}>
              <div className="flex items-center gap-1 mb-1">
                {config.icon}
                <span className={`font-medium text-xs ${config.color.replace("100", "700")}`}>{config.label}</span>
              </div>
              <p className="text-[10px] text-muted-foreground">{config.description}</p>
            </div>
          ))}
        </div>
        <div className="my-3 p-3 bg-primary/5 rounded-lg text-xs">
          <p className="font-medium text-primary">Giọng mẫu nam/nữ luân phiên:</p>
          <p className="text-muted-foreground my-1">Mỗi câu tiếp theo tự động chuyển giọng (nữ → nam → nữ...) giúp quen nghe cả hai giọng nói.</p>
        </div>
      </div>
    </div>
  );
}