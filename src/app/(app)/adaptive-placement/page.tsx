"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Trophy, XCircle, Loader2, Timer, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  getAdaptivePlacementQuestions,
  createInitialAdaptiveState,
  recordAdaptiveAnswer,
  shouldEndAdaptiveTest,
  scoreAdaptivePlacement,
  type AdaptivePlacementState,
  type AdaptivePlacementQuestion,
} from "@/lib/content/adaptive-placement";
import { logSession } from "@/lib/progress";
import { speakChinese } from "@/lib/speech";

export default function AdaptivePlacementPage() {
  const [state, setState] = useState<AdaptivePlacementState>(createInitialAdaptiveState());
  const [question, setQuestion] = useState<AdaptivePlacementQuestion | null>(null);
  const [choice, setChoice] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [result, setResult] = useState<ReturnType<typeof scoreAdaptivePlacement> | null>(null);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const questions = getAdaptivePlacementQuestions();
    const initial = questions.find(q => q.id === state.currentQuestionId);
    setQuestion(initial ?? null);
  }, [state.currentQuestionId]);

  useEffect(() => {
    const interval = setInterval(() => setElapsed(Math.round((Date.now() - state.startTime) / 60000)), 1000);
    return () => clearInterval(interval);
  }, [state.startTime]);

  const choose = useCallback((i: number) => {
    if (choice !== null || !question) return;
    setChoice(i);
  }, [choice, question]);

  const next = useCallback(() => {
    if (!question || choice === null) return;
    
    const timeSpent = Date.now() - state.startTime;
    const newState = recordAdaptiveAnswer(state, question.id, choice, timeSpent);
    setState(newState);
    
    if (shouldEndAdaptiveTest(newState)) {
      const scored = scoreAdaptivePlacement(newState);
      logSession({ 
        type: "test", 
        score: scored.score, 
        total: scored.total, 
        examId: "adaptive-placement", 
        examKind: "placement" 
      }, scored.elapsedMinutes * 60000);
      setResult(scored);
      setShowResult(true);
      return;
    }
    
    const nextQ = getAdaptivePlacementQuestions().find(q => q.id === newState.currentQuestionId);
    setQuestion(nextQ ?? null);
    setChoice(null);
  }, [question, choice, state]);

  if (!question && !showResult) return <Loader2 className="mx-auto h-6 w-6 animate-spin" />;

  if (showResult && result) {
    const label = result.level === "hsk4" ? "HSK 4" : 
                  result.level === "hsk3" ? "HSK 3" : 
                  result.level === "hsk2" ? "HSK 2" : 
                  result.level === "hsk1" ? "HSK 1" : "Mới bắt đầu (Nhập môn)";
    const route = `/onboarding?level=${result.level}`;
    
    return (
      <div className="mx-auto max-w-2xl space-y-4 p-4 md:p-8">
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 mb-3">
            <Trophy className="h-5 w-5 text-amber-500" />
            <h2 className="text-lg font-bold">Kết quả bài xếp trình độ thích ứng</h2>
          </div>
          <p className="text-sm text-muted-foreground mb-4">
            Cấp độ: <span className="font-semibold text-primary">{label}</span> ·
            {result.score}/{result.total} đúng ({result.percent}%) ·
            Thời gian: {result.elapsedMinutes} phút
          </p>
          
          <div className="space-y-2 text-sm max-h-64 overflow-y-auto">
            {result.detail.map((d) => {
              const q = getAdaptivePlacementQuestions().find((x) => x.id === d.id);
              return (
                <div key={d.id} className="flex items-start justify-between gap-2 border-b pb-2 last:border-0">
                  <div className="flex-1 truncate">{q?.prompt ?? d.id}</div>
                  <span className={cn("text-xs font-semibold", d.correct ? "text-emerald-600" : "text-red-600")}>
                    {d.correct ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                  </span>
                </div>
              );
            })}
          </div>
          
          <p className="mt-3 text-xs text-muted-foreground">
            Gợi ý: {result.level === "beginner" ? "Bắt đầu từ bài nhập môn." : 
                   result.level === "hsk1" ? "Học HSK 1." : 
                   result.level === "hsk2" ? "Học HSK 2." : 
                   result.level === "hsk3" ? "Học HSK 3." : "Học HSK 4."}
          </p>
        </div>
        <div className="flex gap-3">
          <Link href={route}><Button size="lg" className="flex-1"><ArrowRight className="h-4 w-4 mr-2" />Bắt đầu học</Button></Link>
          <Button variant="outline" size="lg" onClick={() => { setState(createInitialAdaptiveState()); setShowResult(false); setResult(null); setChoice(null); setElapsed(0); }}>Làm lại</Button>
        </div>
      </div>
    );
  }

  // At this point, question is guaranteed to be non-null
  const currentQuestion = question!;
  const pct = Math.round(((state.questionsSeen + 1) / 25) * 100);
  const elapsedMinutes = Math.round(elapsed);
  const isListening = currentQuestion.type === "listening";

  return (
    <div className="mx-auto max-w-md space-y-5 p-4 md:p-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2"><Trophy className="h-5 w-5 text-primary" /><h1 className="text-xl font-bold">Bài xếp trình độ thích ứng</h1></div>
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Timer className="h-3 w-3" />{elapsedMinutes}′ / 15′
          <Zap className="h-3 w-3 ml-2" />{state.total} câu
        </div>
      </div>
      <p className="text-sm text-muted-foreground">25 câu tối đa, 15 phút: từ vựng, ngữ pháp, nghe. Độ khó thích ứng theo đáp án.</p>
      <div className="h-1.5 rounded-full bg-muted w-full"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(pct, 100)}%` }} /></div>
      <div className="text-xs text-muted-foreground text-right">{state.questionsSeen + 1} câu (tối đa 25)</div>

      <div className="rounded-xl border border-border bg-card p-5">
        <p className="text-sm text-muted-foreground mb-3">
          {isListening ? "Nghe và chọn nghĩa đúng." : currentQuestion.prompt}
        </p>
        {isListening && currentQuestion.hanzi && (
          <Button variant="outline" onClick={() => speakChinese(currentQuestion.hanzi!)} className="mb-3">
            Nghe câu hỏi
          </Button>
        )}
        {!isListening && currentQuestion.hanzi && <p className="text-3xl font-mono font-bold mb-3">{currentQuestion.hanzi}</p>}
        {!isListening && currentQuestion.pinyin && <p className="text-xs text-muted-foreground mb-3">{currentQuestion.pinyin}</p>}
        <div className="grid gap-2 sm:grid-cols-2">
          {currentQuestion.options.map((opt, i) => {
            const isCorrect = choice !== null && i === currentQuestion.answer;
            const isChosen = choice === i;
            return (
              <Button key={i} type="button" onClick={() => choose(i)} disabled={choice !== null}
                className={cn("flex items-center justify-between rounded-xl border px-4 py-3 text-left text-sm transition",
                  choice === null ? "border-border bg-white hover:border-primary/50 hover:bg-primary/5"
                    : isCorrect ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                      : isChosen ? "border-red-300 bg-red-50 text-red-700" : "border-border bg-white opacity-60")}>
                <span>{opt}</span>
                {choice !== null && isCorrect && <CheckCircle2 className="h-4 w-4" />}
                {choice !== null && isChosen && !isCorrect && <XCircle className="h-4 w-4" />}
              </Button>
            );
          })}
        </div>
        {choice !== null && (
          <div className="mt-3 space-y-2">
            <p className={cn("rounded-xl p-2 text-xs", choice === currentQuestion.answer ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-red-50 text-red-700 border-red-200")}>
              {choice === currentQuestion.answer ? "Chính xác!" : "Chưa đúng."}
            </p>
            <p className="text-xs text-muted-foreground">{currentQuestion.explanation}</p>
          </div>
        )}
      </div>

      <div className="flex gap-3">
        {choice !== null && (
          <Button onClick={next} className="flex-1">
            {shouldEndAdaptiveTest(recordAdaptiveAnswer(state, currentQuestion.id, choice, 0)) ? "Xem kết quả" : "Câu tiếp"}<ArrowRight className="h-4 w-4 ml-2" />
          </Button>
        )}
        {choice === null && <Button variant="outline" size="sm" disabled>Chọn đáp án để tiếp</Button>}
      </div>
    </div>
  );
}