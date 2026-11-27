"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, Square, Volume2, RotateCcw, ChevronRight, Clock, FastForward, SkipBack, SkipForward, Play, Pause } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { useSpeechMetrics } from "@/lib/pronunciation/useSpeechMetrics";
import { speakChinese, stopSpeaking } from "@/lib/speech";
import { logSession } from "@/lib/progress";
import { cn } from "@/lib/utils";

export type ShadowingSentence = {
  id: string;
  zh: string;
  pinyin: string;
  vi: string;
  startTime: number;
  endTime: number;
  audioUrl?: string;
};

export type ShadowingLesson = {
  id: string;
  title: string;
  level: "Mới bắt đầu" | "HSK 1" | "HSK 2" | "HSK 3" | "HSK 4+";
  topic: string;
  sentences: ShadowingSentence[];
  audioUrl: string;
  duration: number;
};

const SPEEDS = [0.6, 0.8, 1.0] as const;
export type ShadowingSpeed = typeof SPEEDS[number];

export const SHADOWING_LESSONS: ShadowingLesson[] = [
  {
    id: "shadow-greeting",
    title: "Chào hỏi cơ bản",
    level: "Mới bắt đầu",
    topic: "Giao tiếp hàng ngày",
    audioUrl: "/audio/shadow/greeting.mp3",
    duration: 30,
    sentences: [
      { id: "s1", zh: "你好！", pinyin: "nǐ hǎo!", vi: "Xin chào!", startTime: 0, endTime: 1.5 },
      { id: "s2", zh: "你叫什么名字？", pinyin: "nǐ jiào shén me míng zi?", vi: "Bạn tên là gì?", startTime: 1.5, endTime: 3.5 },
      { id: "s3", zh: "我叫林明。", pinyin: "wǒ jiào lín míng.", vi: "Tôi tên Lâm Minh.", startTime: 3.5, endTime: 5.5 },
      { id: "s4", zh: "很高兴认识你。", pinyin: "hěn gāo xìng rèn shí nǐ.", vi: "Rất vui được gặp bạn.", startTime: 5.5, endTime: 8 },
      { id: "s5", zh: "你是哪国人？", pinyin: "nǐ shì nǎ guó rén?", vi: "Bạn là người nước nào?", startTime: 8, endTime: 10 },
      { id: "s6", zh: "我是越南人。", pinyin: "wǒ shì yuè nán rén.", vi: "Tôi là người Việt Nam.", startTime: 10, endTime: 12 },
    ],
  },
  {
    id: "shadow-ordering",
    title: "Gọi món ở quán ăn",
    level: "HSK 1",
    topic: "Ẩm thực",
    audioUrl: "/audio/shadow/ordering.mp3",
    duration: 45,
    sentences: [
      { id: "s1", zh: "服务员，买单。", pinyin: "fú wù yuán, mǎi dān.", vi: "Nhân viên, thanh toán.", startTime: 0, endTime: 3 },
      { id: "s2", zh: "我想点一份宫保鸡丁。", pinyin: "wǒ xiǎng diǎn yī fèn gōng bǎo jī dīng.", vi: "Tôi muốn gọi một phần gà kho nồng.", startTime: 3, endTime: 6 },
      { id: "s3", zh: "要一碗米饭。", pinyin: "yào yī wǎn mǐ fàn.", vi: "Cho một bát cơm.", startTime: 6, endTime: 8 },
      { id: "s4", zh: "不要太辣。", pinyin: "bù yào tài là.", vi: "Đừng quá cay.", startTime: 8, endTime: 10 },
      { id: "s5", zh: "请给我一杯水。", pinyin: "qǐng gěi wǒ yī bēi shuǐ.", vi: "Cho tôi một cốc nước.", startTime: 10, endTime: 13 },
    ],
  },
  {
    id: "shadow-shopping",
    title: "Mua sắm và trả giá",
    level: "HSK 2",
    topic: "Mua sắm",
    audioUrl: "/audio/shadow/shopping.mp3",
    duration: 60,
    sentences: [
      { id: "s1", zh: "这个多少钱？", pinyin: "zhè ge duō shǎo qián?", vi: "Cái này bao nhiêu tiền?", startTime: 0, endTime: 3 },
      { id: "s2", zh: "太贵了，能便宜一点吗？", pinyin: "tài guì le, néng pián yi yī diǎn ma?", vi: "Quá đắt, có được giảm giá chút không?", startTime: 3, endTime: 7 },
      { id: "s3", zh: "我买两个。", pinyin: "wǒ mǎi liǎng ge.", vi: "Tôi mua hai cái.", startTime: 7, endTime: 9 },
      { id: "s4", zh: "给我包一下。", pinyin: "gěi wǒ bāo yī xià.", vi: "Đóng hộp cho tôi nhé.", startTime: 9, endTime: 11 },
    ],
  },
  {
    id: "shadow-directions",
    title: "Hỏi đường",
    level: "HSK 2",
    topic: "Di chuyển",
    audioUrl: "/audio/shadow/directions.mp3",
    duration: 40,
    sentences: [
      { id: "s1", zh: "请问，地铁站怎么走？", pinyin: "qǐng wèn, dì tiě zhàn zěn me zǒu?", vi: "Cho hỏi, ga tàu điện đi thế nào?", startTime: 0, endTime: 4 },
      { id: "s2", zh: "直走，然后右转。", pinyin: "zhí zǒu, rán hòu yòu zhuǎn.", vi: "Đi thẳng, sau đó rẽ phải.", startTime: 4, endTime: 7 },
      { id: "s3", zh: "大概要走十分钟。", pinyin: "dà gài yào zǒu shí fēn zhōng.", vi: "Khoảng đi 10 phút.", startTime: 7, endTime: 10 },
      { id: "s4", zh: "谢谢您的帮助。", pinyin: "xiè xiè nín de bāng zhù.", vi: "Cảm ơn sự giúp đỡ của bạn.", startTime: 10, endTime: 13 },
    ],
  },
  {
    id: "shadow-doctor",
    title: "Khám bệnh",
    level: "HSK 3",
    topic: "Y tế",
    audioUrl: "/audio/shadow/doctor.mp3",
    duration: 50,
    sentences: [
      { id: "s1", zh: "医生，我头疼。", pinyin: "yī shēng, wǒ tóu téng.", vi: "Bác sĩ ơi, tôi đau đầu.", startTime: 0, endTime: 3 },
      { id: "s2", zh: "还有嗓子疼。", pinyin: "hái yǒu sǎng zi téng.", vi: "Còn đau họng nữa.", startTime: 3, endTime: 5 },
      { id: "s3", zh: "大概两天了。", pinyin: "dà gài liǎng tiān le.", vi: "Khoảng 2 ngày rồi.", startTime: 5, endTime: 7 },
      { id: "s4", zh: "请开点药。", pinyin: "qǐng kāi diǎn yào.", vi: "Cho kê đơn thuốc nhé.", startTime: 7, endTime: 9 },
    ],
  },
];

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export default function ShadowingPage() {
  const [lesson, setLesson] = useState<ShadowingLesson>(SHADOWING_LESSONS[0]);
  const [speed, setSpeed] = useState<ShadowingSpeed>(1.0);
  const [currentSentenceIndex, setCurrentSentenceIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [step, setStep] = useState<"idle" | "listening" | "result">("idle");
  const [metrics, setMetrics] = useState<{ onsetLatency: number; toneAccuracy: number } | null>(null);
  const [showPinyin, setShowPinyin] = useState(true);
  const [showVi, setShowVi] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const speech = useSpeechMetrics({
    targetPinyin: lesson.sentences[currentSentenceIndex]?.pinyin,
    onResult: (result) => {
      setMetrics({
        onsetLatency: result.metrics.onsetLatency,
        toneAccuracy: result.metrics.toneAccuracy,
      });
      setStep("result");
    },
  });

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      URL.revokeObjectURL(audioRef.current.src);
    }
    audioRef.current = new Audio(lesson.audioUrl);
    audioRef.current.playbackRate = speed;
    setCurrentSentenceIndex(0);
    setCurrentTime(0);
    setIsPlaying(false);
    setStep("idle");
    setMetrics(null);
  }, [lesson, speed]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateTime = () => setCurrentTime(audio.currentTime);
    audio.addEventListener("timeupdate", updateTime);
    audio.addEventListener("ended", () => setIsPlaying(false));
    return () => {
      audio.removeEventListener("timeupdate", updateTime);
      audio.removeEventListener("ended", () => setIsPlaying(false));
    };
  }, []);

  useEffect(() => {
    if (speech.error) toast.error(speech.error);
  }, [speech.error]);

  useEffect(() => {
    const sentences = lesson.sentences;
    for (let i = sentences.length - 1; i >= 0; i--) {
      if (currentTime >= sentences[i].startTime) {
        setCurrentSentenceIndex(i);
        break;
      }
    }
  }, [currentTime, lesson.sentences]);

  const togglePlay = useCallback(() => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().catch(() => toast.error("Không phát được audio"));
      setIsPlaying(true);
    }
  }, [isPlaying]);

  const seekToSentence = useCallback((index: number) => {
    if (!audioRef.current) return;
    const sentence = lesson.sentences[index];
    audioRef.current.currentTime = sentence.startTime;
    setCurrentSentenceIndex(index);
    if (!isPlaying) togglePlay();
  }, [lesson.sentences, isPlaying, togglePlay]);

  const skip = useCallback((delta: number) => {
    if (!audioRef.current) return;
    const newTime = Math.max(0, Math.min(lesson.duration, audioRef.current.currentTime + delta));
    audioRef.current.currentTime = newTime;
  }, [lesson.duration]);

  const handleRecord = useCallback(async () => {
    if (step === "idle") {
      stopSpeaking();
      setStep("listening");
      setMetrics(null);
      await speech.startRecording();
    } else if (step === "listening") {
      speech.stopRecording();
    }
  }, [step, speech]);

  const nextSentence = useCallback(() => {
    stopSpeaking();
    setStep("idle");
    setMetrics(null);
    setCurrentSentenceIndex((i) => Math.min(i + 1, lesson.sentences.length - 1));
    seekToSentence(currentSentenceIndex + 1);
  }, [lesson.sentences.length, seekToSentence]);

  const prevSentence = useCallback(() => {
    stopSpeaking();
    setStep("idle");
    setMetrics(null);
    setCurrentSentenceIndex((i) => Math.max(i - 1, 0));
    seekToSentence(currentSentenceIndex - 1);
  }, [seekToSentence]);

  const retry = useCallback(() => {
    stopSpeaking();
    setStep("idle");
    setMetrics(null);
  }, []);

  const currentSentence = lesson.sentences[currentSentenceIndex];
  const isRecording = speech.state === "listening" || speech.state === "speaking";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-1 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-primary">Shadowing đồng bộ</h1>
          <p className="text-sm text-muted-foreground">
            {lesson.title} · {lesson.level} · {lesson.topic}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowPinyin((p) => !p)}>
            {showPinyin ? "Ẩn pinyin" : "Pinyin"}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setShowVi((p) => !p)}>
            {showVi ? "Ẩn dịch Việt" : "Dịch Việt"}
          </Button>
        </div>
      </header>

      <Card className="rounded-2xl border border-border p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Tốc độ</span>
            {SPEEDS.map((s) => (
              <Button
                key={s}
                variant={speed === s ? "primary" : "outline"}
                size="sm"
                onClick={() => setSpeed(s)}
              >
                {s}×
              </Button>
            ))}
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="font-mono text-primary">{formatTime(currentTime)}</span>
            <span className="text-muted-foreground">/</span>
            <span className="font-mono">{formatTime(lesson.duration)}</span>
          </div>
        </div>

        <Progress value={(currentTime / lesson.duration) * 100} className="h-2 mb-4" />

        <div className="flex items-center justify-center gap-4 mb-4">
          <Button variant="ghost" size="icon" onClick={() => skip(-5)}>
            <SkipBack className="h-5 w-5" />
          </Button>
          <Button
            variant="primary"
            size="lg"
            onClick={togglePlay}
            className="h-14 w-14"
          >
            {isPlaying ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={() => skip(5)}>
            <SkipForward className="h-5 w-5" />
          </Button>
        </div>

        <div className="space-y-3 max-h-64 overflow-y-auto pr-2">
          {lesson.sentences.map((sentence, index) => (
            <Button
              key={sentence.id}
              variant={
                index === currentSentenceIndex
                  ? "primary"
                  : index < currentSentenceIndex
                  ? "secondary"
                  : "outline"
              }
              size="sm"
              className={cn("w-full justify-start text-left gap-2", index === currentSentenceIndex && "bg-primary/10 border-primary/30")}
              onClick={() => seekToSentence(index)}
            >
              <div className="flex-1 text-left">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="hanzi font-medium">{sentence.zh}</span>
                  {showPinyin && <span className="text-primary text-sm">{sentence.pinyin}</span>}
                  {showVi && <span className="text-muted-foreground text-sm">— {sentence.vi}</span>}
                </div>
                <div className="text-[10px] text-muted-foreground font-mono">
                  {formatTime(sentence.startTime)} – {formatTime(sentence.endTime)}
                </div>
              </div>
              {index === currentSentenceIndex && <Play className="h-4 w-4 text-primary" />}
            </Button>
          ))}
        </div>
      </Card>

      {currentSentence && (
        <Card className="rounded-2xl border border-border p-6 shadow-sm">
          <div className="text-center mb-6">
            <h2 className="text-3xl font-semibold text-foreground hanzi leading-none">{currentSentence.zh}</h2>
            {showPinyin && <p className="mt-2 text-lg text-primary">{currentSentence.pinyin}</p>}
            {showVi && <p className="mt-2 text-sm text-muted-foreground">{currentSentence.vi}</p>}
          </div>

          <div className="flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={handleRecord}
              disabled={speech.state === "processing" || isRecording}
              className={cn(
                "relative flex h-20 w-20 items-center justify-center rounded-full text-white shadow-lg transition-all",
                isRecording ? "bg-red-600 hover:bg-red-700 animate-pulse" : "bg-primary hover:bg-primary/90",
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
            <p className="text-sm text-muted-foreground">
              {speech.state === "processing"
                ? "Đang phân tích..."
                : isRecording
                ? "Đang nghe… nói theo mẫu"
                : "Bấm micro rồi nhại lại câu trên"}
            </p>
            {speech.error && <p className="text-sm text-red-600">{speech.error}</p>}
          </div>

          {metrics && (
            <div className="mt-6 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg border border-border bg-muted/50 p-3">
                <p className="text-muted-foreground">Độ trễ bắt đầu</p>
                <p className="font-semibold text-foreground">{metrics.onsetLatency}ms</p>
              </div>
              <div className="rounded-lg border border-border bg-muted/50 p-3">
                <p className="text-muted-foreground">Thanh điệu</p>
                <p className="font-semibold text-foreground">{Math.round(metrics.toneAccuracy)}%</p>
              </div>
            </div>
          )}
        </Card>
      )}

      {step === "result" && currentSentence && (
        <div className="flex flex-wrap gap-2 justify-center">
          <Button variant="secondary" onClick={retry}>
            <RotateCcw className="h-4 w-4" /> Nói lại
          </Button>
          <Button onClick={nextSentence}>
            Câu tiếp <ChevronRight className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => void speakChinese(currentSentence.zh, 0.9)}>
            <Volume2 className="h-4 w-4" />
          </Button>
        </div>
      )}

      {!step && !metrics && (
        <div className="flex justify-center gap-2">
          <Button variant="outline" onClick={prevSentence} disabled={currentSentenceIndex === 0}>
            <SkipBack className="h-4 w-4" /> Trước
          </Button>
          <Button variant="outline" onClick={nextSentence} disabled={currentSentenceIndex >= lesson.sentences.length - 1}>
            Tiếp <SkipForward className="h-4 w-4" />
          </Button>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card p-4 text-sm">
        <p className="font-semibold text-foreground mb-2">Cách luyện Shadowing</p>
        <ul className="text-muted-foreground space-y-1 list-disc pl-5">
          <li>Nghe câu mẫu → nhại lại ngay (không dừng audio)</li>
          <li>Bắt chước ngữ điệu, thanh điệu, nhịp độ, cảm xúc</li>
          <li>Tốc độ 0.6× để luyện chi tiết, 1.0× để luyện tự nhiên</li>
          <li>Click vào câu bất kỳ để nhảy mốc, nghe lại</li>
        </ul>
      </div>
    </div>
  );
}