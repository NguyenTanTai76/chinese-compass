"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Eraser, Loader2, PencilLine, Play, Search, Volume2 } from "lucide-react";
import { pinyin } from "pinyin-pro";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ResourceMenu } from "@/components/resources/resource-tools";
import { VOCAB } from "@/lib/content/vocab";
import { addXp, isCardSaved, recordReview, saveCard } from "@/lib/progress";
import { speakChinese } from "@/lib/speech";
import { cn } from "@/lib/utils";
import { hanVietFor, loadP6Data } from "@/lib/vocab-dictionary";
import type HanziWriter from "hanzi-writer";
import type { CharacterJson } from "hanzi-writer";

export default function WritingPage() {
  const lesson = useSearchParams().get("lesson");
  return <WritingLesson key={lesson ?? ""} lesson={lesson} />;
}

function WritingLesson({ lesson }: { lesson: string | null }) {
  const singleChars = useMemo(
    () => VOCAB.filter((word) => Array.from(word.hanzi).length === 1),
    [],
  );
  const [query, setQuery] = useState("");
  const initial = lesson && /^\p{Script=Han}$/u.test(lesson) ? lesson : singleChars[0]?.hanzi ?? "我";
  const [choice, setChoice] = useState<{ initial: string; char: string }>();
  const selected = choice?.initial === initial ? choice.char : initial;
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [isAnimating, setIsAnimating] = useState(false);
  const [isQuizzing, setIsQuizzing] = useState(false);
  const [version, setVersion] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [mistakes, setMistakes] = useState<number | null>(null);
  const [outline, setOutline] = useState(true);
  const [hanViet, setHanViet] = useState("");

  const containerRef = useRef<HTMLDivElement | null>(null);
  const writerRef = useRef<HanziWriter | null>(null);

  const filtered = useMemo(() => {
    const term = query.trim();
    const list = term
      ? singleChars.filter(
          (word) =>
            word.hanzi.includes(term) ||
            word.pinyin.toLowerCase().includes(term.toLowerCase()) ||
            word.meaningVi.toLowerCase().includes(term.toLowerCase()),
        )
      : singleChars;
    return list.slice(0, 60);
  }, [query, singleChars]);

  const entry = useMemo(
    () => VOCAB.find((word) => word.hanzi === selected),
    [selected],
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let active = true;
    let writer: HanziWriter | undefined;
    void loadP6Data<Record<string, string>>("han-viet.json")
      .then(readings => { if (active) setHanViet(hanVietFor(selected, readings)); }).catch(() => {});

    async function setup() {
      try {
        const { default: Writer } = await import("hanzi-writer");
        if (!active || !container) return;
        const size = Math.min(320, Math.floor(container.clientWidth) || 280);
        writer = Writer.create(container, selected, {
          width: size, height: size, padding: 12,
          showOutline: true, strokeAnimationSpeed: 1.2, delayBetweenStrokes: 120,
          strokeColor: "#8b0000", outlineColor: "#e5e5e5", highlightColor: "#c2410c",
          charDataLoader: async char => {
            const block = Math.floor(char.codePointAt(0)! / 512);
            const local = await loadP6Data<Record<string, CharacterJson>>(`write-${block}.json`)
              .catch(() => null);
            if (local?.[char]) return local[char];
            const response = await fetch(`https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/${encodeURIComponent(char)}.json`);
            if (!response.ok) throw new Error("Không có dữ liệu nét chữ.");
            return response.json() as Promise<CharacterJson>;
          },
          onLoadCharDataSuccess: () => { if (active) setStatus("ready"); },
          onLoadCharDataError: () => { if (active) setStatus("error"); },
        });
        writerRef.current = writer;
      } catch {
        if (active) setStatus("error");
      }
    }
    void setup();
    return () => {
      active = false;
      writer?.cancelQuiz();
      writerRef.current = null;
      container.replaceChildren();
    };
  }, [selected, version]);

  const animate = useCallback(async () => {
    const writer = writerRef.current;
    if (!writer) return;
    setIsAnimating(true);
    try {
      await writer.animateCharacter();
    } finally {
      if (writerRef.current === writer) setIsAnimating(false);
    }
  }, []);

  const startQuiz = useCallback(() => {
    const writer = writerRef.current;
    if (!writer) return;
    setIsQuizzing(true);
    setMistakes(null);
    setFeedback("Bắt đầu từ nét thứ nhất.");
    writer.quiz({
      acceptBackwardsStrokes: false,
      onCorrectStroke: ({ strokeNum, strokesRemaining }) => {
        setFeedback(`Đúng nét ${strokeNum + 1}. Còn ${strokesRemaining} nét.`);
      },
      onMistake: ({ strokeNum, isBackwards }) => {
        setFeedback(isBackwards ? `Nét ${strokeNum + 1} ngược hướng. Hãy viết lại.` :
          `Nét ${strokeNum + 1} chưa khớp. Hãy viết lại.`);
      },
      onComplete: ({ totalMistakes }) => {
        setIsQuizzing(false);
        setMistakes(totalMistakes);
        const message = `Hoàn thành chữ ${selected}. ${totalMistakes} lần sai nét.`;
        setFeedback(message);
        if (totalMistakes === 0) {
          toast.success(`Viết đúng ${selected}! +6 XP`);
          addXp(6);
        }
      },
    });
  }, [selected]);

  function saveWritingReview() {
    if (mistakes === null) return;
    const saved = isCardSaved(selected) || saveCard(entry ?? {
      hanzi: selected, pinyin: pinyin(selected), meaningVi: hanViet, hskLevel: 1,
    });
    if (!saved || !recordReview(selected, mistakes === 0 ? "good" : mistakes <= 2 ? "hard" : "again")) {
      setFeedback("Chưa lưu được lượt ôn chữ. Hãy thử lại.");
      return;
    }
    setMistakes(null);
    setFeedback(`Đã lưu lượt ôn chữ ${selected} vào flashcard.`);
  }

  function reset() {
    setStatus("loading");
    setIsQuizzing(false);
    setIsAnimating(false);
    setFeedback("");
    setMistakes(null);
    setOutline(true);
    setVersion(previous => previous + 1);
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-bold text-primary">Luyện viết Hán tự</h1>
          <Link className="text-sm underline" href="/dictionary?draw=1">Vẽ tra chữ</Link>
        </div>
        <p className="text-sm text-muted-foreground">
          Xem thứ tự nét chuẩn rồi tự viết lại. Sai nét sẽ được nhắc ngay.
        </p>
      </header>

      <div className="grid gap-5 md:grid-cols-[1fr_340px]">
        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="hanzi text-3xl font-semibold text-primary">{selected}</p>
              <ResourceMenu key={selected} word={selected} />
              <p className="text-sm text-muted-foreground">
                {[entry?.pinyin, entry?.meaningVi, hanViet].filter(Boolean).join(" · ")}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => speakChinese(selected, 0.85)}
            >
              <Volume2 className="h-4 w-4" /> Nghe
            </Button>
          </div>

          <div className="flex min-h-[300px] items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 p-3">
            <div className="relative w-full max-w-xs">
              <div ref={containerRef} className="relative" />
              {status === "loading" && (
                <div className="absolute inset-0 flex items-center justify-center bg-white/70">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              )}
            </div>
          </div>

          {status === "error" && (
            <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              Chưa tải được mẫu nét cho chữ này. Thử lại hoặc chọn chữ khác.
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={animate} disabled={status !== "ready" || isAnimating || isQuizzing}>
              {isAnimating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              Xem nét
            </Button>
            <Button
              variant="success"
              onClick={startQuiz}
              disabled={status !== "ready" || isAnimating || isQuizzing}
            >
              <PencilLine className="h-4 w-4" /> {isQuizzing ? "Đang luyện..." : "Luyện viết"}
            </Button>
            <Button variant="secondary" onClick={reset}>
              <Eraser className="h-4 w-4" /> Xoá bảng
            </Button>
            <Button variant="outline" disabled={status !== "ready" || isAnimating || isQuizzing}
              onClick={() => {
                if (outline) writerRef.current?.hideOutline();
                else writerRef.current?.showOutline();
                setOutline(!outline);
              }}>{outline ? "Ẩn nét mẫu" : "Hiện nét mẫu"}</Button>
            {mistakes !== null && <Button variant="outline" onClick={saveWritingReview}>Lưu lượt ôn chữ</Button>}
          </div>
          {feedback && <p role="status" className="mt-3 text-sm">{feedback}</p>}
          <p className="mt-3 text-xs text-muted-foreground">
            Mẹo: bấm “Luyện viết” rồi vẽ theo đúng thứ tự nét. Sai nét, chữ sẽ
            nhấp nháy nhắc lại.
          </p>
        </section>

        <aside className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Tìm chữ, pinyin, nghĩa..."
              className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="grid max-h-[420px] grid-cols-5 gap-2 overflow-y-auto pr-1">
            {filtered.map((word) => (
              <button
                key={word.hanzi}
                type="button"
                onClick={() => {
                  setChoice({ initial, char: word.hanzi });
                  setHanViet("");
                  reset();
                }}
                className={cn(
                  "hanzi flex h-12 items-center justify-center rounded-lg border text-xl transition",
                  word.hanzi === selected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-white hover:border-primary/40 hover:bg-primary/5",
                )}
                title={`${word.pinyin} — ${word.meaningVi}`}
              >
                {word.hanzi}
              </button>
            ))}
            {filtered.length === 0 && (
              <p className="col-span-5 py-6 text-center text-sm text-muted-foreground">
                Không tìm thấy chữ phù hợp.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
