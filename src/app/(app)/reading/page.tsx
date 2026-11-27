"use client";

import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useCallback, useMemo, useRef, useState } from "react";
import { pinyin } from "pinyin-pro";
import {
  Bookmark,
  BookmarkCheck,
  Languages,
  Loader2,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ResourceMenu } from "@/components/resources/resource-tools";
import { ReadAloud } from "@/components/reading/read-aloud";
import { READING_PASSAGES, type ReadingPassage } from "@/lib/content/reading";
import { readingTranslations } from "@/lib/content/reading-translations";
import { useLessonAudio } from "@/lib/use-lesson-audio";
import type { VocabEntry } from "@/lib/content/vocab";
import { addXp, logSession, saveCard, useStudyState } from "@/lib/progress";
import { segmentText, isCjk } from "@/lib/segment";
import { findSinoVietnamese } from "@/lib/content/sino-vietnamese";
import { speakChinese } from "@/lib/speech";
import { cn } from "@/lib/utils";

type PopupWord = {
  word: string;
  sentence: string;
  entry?: VocabEntry;
  ai?: {
    pinyin: string;
    meaningVi: string;
    exampleZh: string;
    exampleVi: string;
  };
  loading?: boolean;
};

export default function ReadingPage() {
  const lesson = useSearchParams().get("lesson");
  return <ReadingLibrary key={lesson ?? ""} lesson={lesson} />;
}

function ReadingLibrary({ lesson }: { lesson: string | null }) {
  const [passageIndex, setPassageIndex] = useState(() => Math.max(0, READING_PASSAGES.findIndex(item => item.id === lesson)));
  const [topic, setTopic] = useState("");
  const [level, setLevel] = useState(0);
  const filtered = READING_PASSAGES.map((item, index) => ({ item, index }))
    .filter(({ item }) => (!level || item.level === level) && (!topic || item.topic === topic));
  const current = filtered.find(({ index }) => index === passageIndex) ?? filtered[0];
  return <div className="mx-auto max-w-4xl space-y-6">
    <header className="space-y-1">
      <h1 className="text-2xl font-bold text-primary">Đọc hiểu</h1>
      <p className="text-sm text-muted-foreground">Nghe và đọc theo câu, hoặc chạm vào từ để tra và lưu vào flashcard.</p>
    </header>
    <div className="flex flex-wrap gap-3 text-sm">
      <label>Cấp HSK{" "}
        <select value={level} onChange={event => { setLevel(Number(event.target.value)); setTopic(""); }} className="rounded-md border bg-card p-2">
          <option value={0}>Tất cả</option>
          {[...new Set(READING_PASSAGES.map(item => item.level))].sort((a, b) => a - b)
            .map(item => <option key={item} value={item}>HSK {item}</option>)}
        </select>
      </label>
      <label>Chủ đề{" "}
        <select value={topic} onChange={event => setTopic(event.target.value)} className="rounded-md border bg-card p-2">
          <option value="">Tất cả</option>
          {[...new Set(READING_PASSAGES.flatMap(item => (!level || item.level === level) && item.topic ? [item.topic] : []))].sort()
            .map(item => <option key={item} value={item}>{item}</option>)}
        </select>
      </label>
      {current && <label>Bài đọc{" "}
        <select value={current.index} onChange={event => setPassageIndex(Number(event.target.value))} className="max-w-full rounded-md border bg-card p-2">
          {filtered.map(({ item, index }) => <option key={index} value={index}>{item.title}</option>)}
        </select>
      </label>}
    </div>
    {current ? <ReadingExercise key={current.index} passage={current.item} /> : <p>Chưa có bài đọc phù hợp.</p>}
  </div>;
}

function ReadingExercise({ passage }: { passage: ReadingPassage }) {
  const [popup, setPopup] = useState<PopupWord | null>(null);
  const [translations, setTranslations] = useState<string[] | null>(null);
  const [translating, setTranslating] = useState(false);
  const [showPinyin, setShowPinyin] = useState(false);
  const [showTranslation, setShowTranslation] = useState(false);
  const [rate, setRate] = useState(1);
  const [oralLine, setOralLine] = useState<number>();
  const { playback, play, stop, error: audioError } = useLessonAudio();
  const lines = passage.sentences.map((text, index) => ({ key: `reading-${passage.id}-${index}`, text }));
  const fallbackPinyin = popup && !popup.entry ? pinyin(popup.word) : null;
  const availableTranslations = readingTranslations[passage.id] ?? translations;

  const { state } = useStudyState();
  const segments = useMemo(
    () => passage.sentences.map((sentence) => segmentText(sentence)),
    [passage],
  );

  const savedSet = useMemo(
    () => new Set(state.cards.map((card) => card.hanzi)),
    [state.cards],
  );

  const translate = useCallback(async () => {
    setTranslating(true);
    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sentences: passage.sentences }),
      });
      const data = (await res.json()) as { translations?: string[]; error?: string };
      if (!res.ok || !data.translations) {
        toast.error(data.error ?? "Chưa dịch được, thử lại nhé");
        return;
      }
      setTranslations(data.translations);
      setShowTranslation(true);
    } catch {
      toast.error("Mất kết nối, thử lại nhé");
    } finally {
      setTranslating(false);
    }
  }, [passage.sentences]);

  const lookupAi = useCallback(async () => {
    if (!popup) return;
    const pending = { ...popup, loading: true };
    setPopup(pending);
    try {
      const res = await fetch("/api/lookup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ word: popup.word, context: popup.sentence }),
      });
      const data = (await res.json()) as {
        pinyin?: string;
        meaningVi?: string;
        exampleZh?: string;
        exampleVi?: string;
        error?: string;
      };
      if (!res.ok) {
        toast.error(data.error ?? "Không tra được từ này");
        setPopup((prev) => prev === pending ? { ...pending, loading: false } : prev);
        return;
      }
      setPopup((prev) =>
        prev === pending
          ? {
              ...prev,
              loading: false,
              ai: {
                pinyin: data.pinyin ?? "",
                meaningVi: data.meaningVi ?? "",
                exampleZh: data.exampleZh ?? "",
                exampleVi: data.exampleVi ?? "",
              },
            }
          : prev,
      );
    } catch {
      toast.error("Mất kết nối, thử lại nhé");
      setPopup((prev) => prev === pending ? { ...pending, loading: false } : prev);
    }
  }, [popup]);

  const sinoVietnamese = popup ? findSinoVietnamese(popup.word) : undefined;
  const save = useCallback(() => {
    if (!popup) return;
    const meaning = popup.entry?.meaningVi ?? popup.ai?.meaningVi ?? sinoVietnamese?.meaningVi;
    const reading = popup.entry?.pinyin ?? popup.ai?.pinyin ?? sinoVietnamese?.pinyin;
    if (!meaning || !reading) {
      toast.error("Cần tra nghĩa trước khi lưu");
      return;
    }
    const added = saveCard({
      hanzi: popup.word,
      pinyin: reading,
      meaningVi: meaning,
      hskLevel: popup.entry?.hskLevel ?? sinoVietnamese?.hskLevel ?? passage.level,
    });
    if (added) {
      addXp(2);
      toast.success("Đã lưu vào flashcard");
    } else {
      toast.info("Từ này đã có trong flashcard");
    }
  }, [passage.level, popup, sinoVietnamese]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {passage.title}
            </h2>
            <p className="text-xs text-muted-foreground">
              HSK {passage.level === 7 ? "7–9" : passage.level} · {passage.sentences.length} câu · {passage.wordCount} chữ
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={playback ? stop : () => play(lines, rate)}>
              <Volume2 className="h-4 w-4" />
              {playback ? "Dừng" : "Nghe cả bài"}
            </Button>
            <Button size="sm" variant="outline" aria-pressed={showPinyin} onClick={() => setShowPinyin(!showPinyin)}>Pinyin</Button>
            {availableTranslations ? <Button size="sm" variant="outline" aria-pressed={showTranslation}
              onClick={() => setShowTranslation(!showTranslation)}>Dịch Việt</Button> :
            <Button
              size="sm"
              variant="secondary"
              onClick={translate}
              disabled={translating}
            >
              {translating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Languages className="h-4 w-4" />
              )}
              Dịch bằng AI
            </Button>}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
          <label>Tốc độ{" "}<select className="rounded border bg-background p-1" value={rate}
            onChange={event => { stop(); setRate(Number(event.target.value)); }}>
            {[0.5, 0.75, 1, 1.25, 1.5].map(value => <option key={value} value={value}>{value}×</option>)}
          </select></label>
          {playback && <p role="status">{playback.phase === "loading" ? "Đang tải câu" : "Đang đọc câu"} {playback.index + 1} · {playback.source === "clip" ? "Audio AI" : "Giọng thiết bị"}</p>}
          {audioError && <p role="status">{audioError}</p>}
        </div>

        <div className="mt-6 space-y-4">
          {segments.map((line, lineIndex) => (
            <div key={lineIndex} aria-current={playback?.phase === "speaking" && playback.index === lineIndex ? "true" : undefined}
              className="space-y-1 rounded-lg border border-transparent p-2 transition-colors aria-[current=true]:border-primary/40 aria-[current=true]:bg-primary/10">
              <div className="flex items-start gap-2">
                <button type="button" className="mt-2 rounded p-1 text-primary hover:bg-primary/10" aria-label={`Nghe câu ${lineIndex + 1}`}
                  onClick={() => play(lines, rate, { start: lineIndex, lineOnly: true })}><Volume2 className="h-4 w-4" /></button>
              <p lang="zh" className="hanzi flex flex-wrap gap-1 text-2xl leading-relaxed">
                {line.map((segment, segmentIndex) =>
                  isCjk(segment.text) ? (
                    <button
                      key={`${segment.text}-${segmentIndex}`}
                      type="button"
                      onClick={() =>
                        setPopup({
                          word: segment.text,
                          sentence: passage.sentences[lineIndex],
                          entry: segment.entry,
                        })
                      }
                      className={cn(
                        "rounded px-0.5 transition hover:bg-primary/10 hover:text-primary",
                        savedSet.has(segment.text) && "bg-amber-50 text-amber-700",
                      )}
                    >
                      {segment.text}
                    </button>
                  ) : (
                    <span key={`${segment.text}-${segmentIndex}`}>
                      {segment.text}
                    </span>
                  ),
                )}
              </p>
              </div>
              {showPinyin && <p className="pl-7 text-sm text-muted-foreground">{pinyin(passage.sentences[lineIndex])}</p>}
              {showTranslation && availableTranslations?.[lineIndex] && (
                <p className="text-sm text-muted-foreground">
                  {availableTranslations[lineIndex]}
                </p>
              )}
            </div>
          ))}
        </div>

        <p className="mt-4 text-xs text-muted-foreground">
          Chữ tô vàng là từ bạn đã lưu vào flashcard.
        </p>
      </section>

      <section className="space-y-2 rounded-xl border bg-card p-4">
        <h3 className="font-semibold">Đọc thành tiếng</h3>
        <label className="text-sm">Câu mẫu{" "}
          <select value={oralLine ?? ""} className="rounded border bg-background p-1"
            onChange={event => setOralLine(event.target.value === "" ? undefined : Number(event.target.value))}>
            <option value="">Chọn câu</option>
            {lines.map((line, index) => <option key={line.key} value={index}>Câu {index + 1}</option>)}
          </select>
        </label>
        {oralLine !== undefined && <ReadAloud key={oralLine} sentence={passage.sentences[oralLine]} onStart={stop} />}
      </section>

      {passage.check && <ReadingCheck key={passage.id} passageId={passage.id} check={passage.check} />}
      <Link className="text-sm underline" href={`/tutor?kind=reading&lesson=${encodeURIComponent(passage.id)}`}>Hỏi Trợ lý AI về bài đọc</Link>
      {popup && (
        <div className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-3">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="hanzi text-3xl font-semibold text-primary">
                  {popup.word}
                </p>
                <p className="text-sm text-muted-foreground">
                  {popup.entry?.pinyin ?? popup.ai?.pinyin ?? sinoVietnamese?.pinyin ?? fallbackPinyin ?? "..."}
                </p>
                <p className="mt-1 text-sm">
                  {popup.entry?.meaningVi ??
                    popup.ai?.meaningVi ??
                    sinoVietnamese?.meaningVi ??
                    "Chưa có trong từ điển nhanh."}
                </p>
                {sinoVietnamese && <p className="text-sm text-muted-foreground">Âm Hán Việt: {sinoVietnamese.hanViet}</p>}
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setPopup(null)}
                aria-label="Đóng"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {popup.ai?.exampleZh && (
              <p className="hanzi mt-3 rounded-lg bg-muted/50 px-3 py-2 text-sm">
                {popup.ai.exampleZh}
                <span className="mt-1 block font-sans text-xs text-muted-foreground">
                  {popup.ai.exampleVi}
                </span>
              </p>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={() => speakChinese(popup.word, 0.85)}>
                <Volume2 className="h-4 w-4" /> Nghe
              </Button>
              <Link className="self-center rounded px-2 py-1 text-sm underline" href={`/dictionary?q=${encodeURIComponent(popup.word)}`}>
                Tra từ điển ngoại tuyến
              </Link>
              <ResourceMenu key={popup.word} word={popup.word} />
              {!popup.entry && !popup.ai && (
                <Button size="sm" variant="outline" onClick={lookupAi} disabled={popup.loading}>
                  {popup.loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  Tra bằng AI
                </Button>
              )}
              <Button
                size="sm"
                variant={savedSet.has(popup.word) ? "success" : "primary"}
                onClick={save}
                disabled={savedSet.has(popup.word)}
              >
                {savedSet.has(popup.word) ? (
                  <BookmarkCheck className="h-4 w-4" />
                ) : (
                  <Bookmark className="h-4 w-4" />
                )}
                {savedSet.has(popup.word) ? "Đã lưu" : "Lưu flashcard"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ReadingCheck({ passageId, check }: { passageId: string; check: NonNullable<ReadingPassage["check"]> }) {
  const [choice, setChoice] = useState<string>();
  const submitted = useRef(false);
  function answer(option: string) {
    if (submitted.current) return;
    submitted.current = true;
    setChoice(option);
    logSession({ type: "test", examKind: "unit", examId: `reading-${passageId}`, score: Number(option === check.answer), total: 1 }, 0);
  }

  return (
    <fieldset className="space-y-3 rounded-xl border border-border p-4">
      <legend className="font-semibold">Cuối bài · {check.prompt}</legend>
      <div className="flex flex-wrap gap-2">
        {check.options.map(option => (
          <Button key={option} variant="outline" disabled={choice !== undefined} onClick={() => answer(option)}>{option}</Button>
        ))}
      </div>
      {choice !== undefined && <p role="status">{choice === check.answer ? "Chính xác." : `Đáp án: ${check.answer}.`} {check.explanation}</p>}
    </fieldset>
  );
}
