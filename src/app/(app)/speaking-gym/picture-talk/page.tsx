"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, Square, Volume2, RotateCcw, ChevronRight, Clock, AlertCircle, TrendingUp, Globe, Hash } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSpeechMetrics } from "@/lib/pronunciation/useSpeechMetrics";
import { speakChinese, stopSpeaking } from "@/lib/speech";
import { logSession } from "@/lib/progress";
import { PICTURE_TALK, FILLER_CUES, PictureLevel } from "@/lib/content/speaking-gym";
import { DRILL_432_SECONDS, nextDrill432Phase, type Drill432Phase } from "@/lib/speaking-gym";
import { cn } from "@/lib/utils";

export interface PictureTalkMetrics {
  onsetLatency: number;
  toneAccuracy: number;
  charsPerMinute: number;
  fillerCount: number;
  viSegments: number;
  silenceEvents: number;
  totalDuration: number;
}

export default function PictureTalkPage() {
  const [phaseIndex, setPhaseIndex] = useState<PictureLevel>("mô tả");
  const [drillPhase, setDrillPhase] = useState<Drill432Phase>("four");
  const [step, setStep] = useState<"idle" | "listening" | "result">("idle");
  const [fillerIndex, setFillerIndex] = useState(0);
  const [showFiller, setShowFiller] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(DRILL_432_SECONDS.four);
  const [metrics, setMetrics] = useState<PictureTalkMetrics | null>(null);
  const [silenceTimer, setSilenceTimer] = useState<NodeJS.Timeout | null>(null);
  const [fillerHistory, setFillerHistory] = useState<string[]>([]);
  const [transcript, setTranscript] = useState("");
  const [charCount, setCharCount] = useState(0);
  const [viSegmentCount, setViSegmentCount] = useState(0);

  const item = PICTURE_TALK.find((i) => i.level === phaseIndex) ?? PICTURE_TALK[0];
  const filler = FILLER_CUES[fillerIndex % FILLER_CUES.length];

  const speech = useSpeechMetrics({
    onMetrics: (result) => {
      const newMetrics: PictureTalkMetrics = {
        onsetLatency: result.onsetLatency,
        toneAccuracy: result.toneAccuracy,
        charsPerMinute: result.charsPerMinute,
        fillerCount: result.fillerCount,
        viSegments: result.viSegments,
        silenceEvents: result.longPauseCount,
        totalDuration: result.speechDuration,
      };
      setMetrics(newMetrics);
      setCharCount(result.charCount);
      setViSegmentCount(result.viSegments);
      setStep("result");
    },
  });

  const startRecording = useCallback(async () => {
    stopSpeaking();
    setStep("listening");
    setMetrics(null);
    setTranscript("");
    setCharCount(0);
    setViSegmentCount(0);
    setFillerHistory([]);
    setSecondsLeft(DRILL_432_SECONDS[drillPhase]);
    await speech.startRecording();
    
    // Start silence detection (3s)
    const timer = setTimeout(() => {
      if (step === "listening") {
        setShowFiller(true);
        setFillerHistory((prev) => [...prev, filler.zh]);
      }
    }, 3000);
    setSilenceTimer(timer);
  }, [speech, drillPhase, step, filler.zh]);

  const stopRecording = useCallback(() => {
    if (silenceTimer) {
      clearTimeout(silenceTimer);
      setSilenceTimer(null);
    }
    speech.stopRecording();
  }, [speech, silenceTimer]);

  const nextPhase = useCallback(() => {
    stopSpeaking();
    if (silenceTimer) {
      clearTimeout(silenceTimer);
      setSilenceTimer(null);
    }
    setStep("idle");
    setMetrics(null);
    setShowFiller(false);
    setFillerHistory([]);
    
    const np = nextDrill432Phase(drillPhase);
    setDrillPhase(np);
    setSecondsLeft(DRILL_432_SECONDS[np]);
    
    if (np === "four") {
      const levels: PictureLevel[] = ["mô tả", "kể chuyện", "ý kiến", "dạy lại"];
      const idx = levels.indexOf(phaseIndex);
      setPhaseIndex(levels[(idx + 1) % levels.length]);
    }
  }, [drillPhase, phaseIndex, silenceTimer]);

  const retry = useCallback(() => {
    stopSpeaking();
    if (silenceTimer) {
      clearTimeout(silenceTimer);
      setSilenceTimer(null);
    }
    setStep("idle");
    setMetrics(null);
    setShowFiller(false);
    setFillerHistory([]);
    setTranscript("");
    setCharCount(0);
    setViSegmentCount(0);
    setSecondsLeft(DRILL_432_SECONDS[drillPhase]);
  }, [drillPhase, silenceTimer]);

  const toggleFiller = useCallback(() => setShowFiller((s) => !s), []);
  const nextFiller = useCallback(() => setFillerIndex((i) => i + 1), []);

  useEffect(() => {
    if (speech.error) toast.error(speech.error);
  }, [speech.error]);

  useEffect(() => {
    let t: NodeJS.Timeout;
    if (step === "listening" && secondsLeft > 0) {
      t = setInterval(() => setSecondsLeft((s) => (s > 1 ? s - 1 : 0)), 1000);
    } else if (step === "listening" && secondsLeft === 0) {
      stopRecording();
    }
    return () => clearTimeout(t);
  }, [step, secondsLeft, stopRecording]);

  // Reset silence timer when user speaks
  useEffect(() => {
    if (step === "listening" && speech.state === "speaking" && silenceTimer) {
      clearTimeout(silenceTimer);
      const newTimer = setTimeout(() => {
        if (step === "listening") {
          setShowFiller(true);
          setFillerHistory((prev) => [...prev, FILLER_CUES[fillerIndex % FILLER_CUES.length].zh]);
        }
      }, 3000);
      setSilenceTimer(newTimer);
    }
  }, [speech.state, step, silenceTimer, fillerIndex]);

  if (!item) return null;

  const isRecording = speech.state === "listening" || speech.state === "speaking";
  const progress = ((DRILL_432_SECONDS[drillPhase] - secondsLeft) / DRILL_432_SECONDS[drillPhase]) * 100;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold text-primary">Mô tả tranh (Picture Talk)</h1>
        <p className="text-sm text-muted-foreground">
          4 tầng: mô tả → kể chuyện → ý kiến → dạy lại. Bài 4/3/2, im quá 3s
          tự động hiện gợi ý từ đệm tiếng Trung. Theo dõi: 字/phút, filler, vi_segments.
        </p>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={phaseIndex} onValueChange={value => {
          if (value === "mô tả" || value === "kể chuyện" || value === "ý kiến" || value === "dạy lại") setPhaseIndex(value);
        }}>
          <TabsList className="grid w-full grid-cols-4">
            {["mô tả", "kể chuyện", "ý kiến", "dạy lại"].map((level) => (
              <TabsTrigger key={level} value={level as PictureLevel} onClick={() => {
                setDrillPhase("four");
                setSecondsLeft(DRILL_432_SECONDS.four);
                setStep("idle");
                setMetrics(null);
                setShowFiller(false);
                setFillerHistory([]);
              }}>
                {level}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className={cn(
            "px-2 py-0.5 rounded text-white",
            drillPhase === "four" && "bg-primary",
            drillPhase === "three" && "bg-emerald-500",
            drillPhase === "two" && "bg-amber-500",
            drillPhase === "done" && "bg-muted"
          )}>
            {drillPhase === "four" ? "4′" : drillPhase === "three" ? "3′" : drillPhase === "two" ? "2′" : "xong"}
          </span>
          <span className="font-mono font-semibold">{secondsLeft}s</span>
        </div>
      </div>

      <Card className="rounded-2xl border border-border p-6 shadow-sm">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <img
              src={item.imageUrl}
              alt={item.altVi}
              className="w-full max-w-md rounded-xl border border-border bg-muted"
            />
            <p className="mt-2 text-xs text-muted-foreground text-center">
              {item.altVi}
            </p>
          </div>
          <h2 className="text-lg font-semibold text-foreground">{item.titleVi}</h2>
          <p className="text-sm text-foreground text-center">{item.promptVi}</p>
          <p className="text-xs text-muted-foreground">
            Giới hạn {item.timeLimitSec} giây
          </p>
        </div>

        <Progress value={progress} className="h-2 mt-4" />

        <div className="mt-6 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={startRecording}
            disabled={speech.state === "processing" || isRecording}
            className={cn(
              "relative flex h-20 w-20 items-center justify-center rounded-full text-white shadow-lg transition-all",
              isRecording
                ? "bg-red-600 hover:bg-red-700 animate-pulse"
                : "bg-primary hover:bg-primary/90",
              speech.state === "processing" && "opacity-70",
            )}
            aria-label={isRecording ? "Dừng ghi âm" : "Bắt đầu nói"}
          >
            {speech.state === "processing" ? (
              <Skeleton className="h-10 w-10" />
            ) : isRecording ? (
              <Square className="h-10 w-10" />
            ) : (
              <Mic className="h-12 w-12" />
            )}
          </button>
          <p className="text-sm text-muted-foreground text-center">
            {speech.state === "processing"
              ? "Đang phân tích..."
              : isRecording
              ? `Đang nói… (${secondsLeft}s còn lại) — im quá 3s sẽ hiện từ đệm`
              : "Bấm micro rồi nói theo chủ đề trên"}
          </p>
          {speech.error && <p className="text-sm text-red-600">{speech.error}</p>}
        </div>

        {showFiller && fillerHistory.length > 0 && (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            <div className="flex items-center gap-2 mb-2">
              <AlertCircle className="h-4 w-4" />
              <span className="font-semibold">Phát hiện im lặng &gt; 3s — Gợi ý từ đệm:</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {fillerHistory.map((f, idx) => (
                <span key={idx} className="px-2 py-1 bg-white/50 rounded border text-[10px] hanzi">
                  {f}
                </span>
              ))}
            </div>
            <div className="mt-2 flex items-center gap-2">
              <span className="hanzi font-semibold">{filler.zh}</span>
              <span className="text-primary">{filler.pinyin}</span>
              <span>— {filler.vi}</span>
              <Button variant="ghost" size="sm" onClick={nextFiller} className="ml-auto">
                Gợi ý khác
              </Button>
            </div>
            <p className="mt-2 text-[10px] opacity-70">
              Hãy dùng từ đệm này để tiếp tục nói, không được dừng lại!
            </p>
          </div>
        )}

        {metrics && (
          <div className="mt-4 space-y-3">
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="rounded-lg border border-border bg-muted/50 p-3">
                <p className="text-muted-foreground">字/phút (chars/min)</p>
                <p className="font-semibold text-foreground">{metrics.charsPerMinute}</p>
                <p className="text-[10px] text-muted-foreground">Tổng ký tự: {charCount}</p>
              </div>
              <div className="rounded-lg border border-border bg-muted/50 p-3">
                <p className="text-muted-foreground">Filler count</p>
                <p className="font-semibold text-foreground">{metrics.fillerCount}</p>
                <p className="text-[10px] text-muted-foreground">Từ đệm đã dùng</p>
              </div>
              <div className="rounded-lg border border-border bg-muted/50 p-3">
                <p className="text-muted-foreground">vi_segments</p>
                <p className="font-semibold text-foreground">{metrics.viSegments}</p>
                <p className="text-[10px] text-muted-foreground">Đoạn tiếng Việt phát hiện</p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="rounded-lg border border-border bg-muted/50 p-3">
                <p className="text-muted-foreground">Độ trễ bắt đầu</p>
                <p className="font-semibold text-foreground">{metrics.onsetLatency}ms</p>
              </div>
              <div className="rounded-lg border border-border bg-muted/50 p-3">
                <p className="text-muted-foreground">Thanh điệu</p>
                <p className="font-semibold text-foreground">{Math.round(metrics.toneAccuracy)}%</p>
              </div>
              <div className="rounded-lg border border-border bg-muted/50 p-3">
                <p className="text-muted-foreground">Sự kiện im lặng</p>
                <p className="font-semibold text-foreground">{metrics.silenceEvents}</p>
                <p className="text-[10px] text-muted-foreground">Tổng: {Math.round(metrics.totalDuration)}s</p>
              </div>
            </div>
          </div>
        )}
      </Card>

      {step === "result" && (
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={retry}>
            <RotateCcw className="h-4 w-4" /> Nói lại
          </Button>
          <Button onClick={nextPhase}>
            {drillPhase === "two" ? "Hoàn thành" : "Tầng tiếp"} <ChevronRight className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => void speakChinese(item.promptVi, 0.9)}>
            <Volume2 className="h-4 w-4" />
          </Button>
        </div>
      )}

      {!step && !metrics && (
        <div className="flex justify-center">
          <Button variant="ghost" size="sm" onClick={nextPhase}>
            Bỏ qua tầng này <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card p-4 text-sm">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <p className="font-semibold text-foreground mb-2 flex items-center gap-1">
              <TrendingUp className="h-4 w-4" /> Quy tắc "Không dừng"
            </p>
            <ul className="text-muted-foreground space-y-1 list-disc pl-5 text-xs">
              <li>Im lặng &gt; 3 giây → tự động hiện gợi ý từ đệm tiếng Trung</li>
              <li>Bắt buộc dùng từ đệm để tiếp tục nói (không được dừng)</li>
              <li>Mỗi lần im lặng được ghi nhận vào metrics (silenceEvents)</li>
              <li>Filler count: số từ đệm thực tế phát hiện trong giọng nói</li>
            </ul>
          </div>
          <div>
            <p className="font-semibold text-foreground mb-2 flex items-center gap-1">
              <Hash className="h-4 w-4" /> Chỉ số đo lường
            </p>
            <ul className="text-muted-foreground space-y-1 list-disc pl-5 text-xs">
              <li><strong>字/phút:</strong> Tốc độ nói (ký tự tiếng Trung/phút)</li>
              <li><strong>Filler count:</strong> Số từ đệm (嗯、这个、那个…)</li>
              <li><strong>vi_segments:</strong> Số đoạn tiếng Việt phát hiện (càng ít càng tốt)</li>
              <li><strong>Silence events:</strong> Số lần im lặng &gt; 3s</li>
            </ul>
          </div>
        </div>
        <div className="mt-3 p-3 bg-primary/5 rounded-lg text-xs">
          <p className="font-medium text-primary">Bài 4/3/2 (4-3-2 drill):</p>
          <p className="text-muted-foreground mt-1">4′: Mô tả chi tiết toàn bộ → 3′: Kể lại ngắn gọn, giữ ý chính → 2′: Trình bày cốt lõi mạch lạc. Mỗi tầng giảm thời gian, buộc não nén thông tin, tăng sự trôi chảy.</p>
        </div>
      </div>
    </div>
  );
}
