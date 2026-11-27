"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { pinyin } from "pinyin-pro";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { DeckTransfer } from "@/components/vocabulary/deck-transfer";
import { ResourceMenu } from "@/components/resources/resource-tools";
import { CATEGORY_LABELS } from "@/lib/content/phrases";
import { vocabularyContext } from "@/lib/content/vocab-context";
import { VOCAB } from "@/lib/content/vocab";
import { recordReview, saveCard, useStudyState } from "@/lib/progress";
import { reviewGrades, type ReviewGrade, type FSRSReviewState } from "@/lib/progress-model";
import { loadSpeechPreferences, speakChinese } from "@/lib/speech";
import { falseFriends, hanVietFor, loadP6Data, normalizeLookup } from "@/lib/vocab-dictionary";

const catalog = [...new Map(VOCAB.map(word => [word.hanzi, word])).values()];
const gradeLabel = { again: "Quên", hard: "Khó", good: "Tạm ổn", easy: "Dễ" };

function getNextIntervals(review: FSRSReviewState | undefined, now: number) {
  if (!review) return { again: "10 phút", hard: "10 phút", good: "1 ngày", easy: "4 ngày" };
  const due = new Date(review.due).getTime();
  const daysAgain = Math.max(0, Math.round((due - now) / 86400000));
  return {
    again: daysAgain > 0 ? `${daysAgain} ngày` : "10 phút",
    hard: daysAgain > 0 ? `${daysAgain} ngày` : "10 phút",
    good: review.scheduledDays > 0 ? `${review.scheduledDays} ngày` : "1 ngày",
    easy: review.scheduledDays > 0 ? `${review.scheduledDays + 1} ngày` : "4 ngày",
  };
}

export default function VocabPage() {
  const params = useSearchParams();
  const lesson = params.get("lesson");
  const mode = params.get("mode") === "review" ? "review" : "learn";
  return <Flashcards key={`${mode}:${lesson ?? ""}`} lesson={lesson} mode={mode} />;
}

function Flashcards({ lesson, mode }: { lesson: string | null; mode: string }) {
  const { state, syncFailed, syncNow, syncing, pendingCount } = useStudyState();
  const [poolMode, setPoolMode] = useState(mode);
  const [filter, setFilter] = useState("all");
  const [level, setLevel] = useState(0);
  const [category, setCategory] = useState("");
  const [query, setQuery] = useState("");
  const [direction, setDirection] = useState("han");
  const [selected, setSelected] = useState(lesson ?? "");
  const [answer, setAnswer] = useState<string>();
  const [meaning, setMeaning] = useState<string>();
  const [readings, setReadings] = useState<Record<string, string>>({});
  const [showPinyin, setShowPinyin] = useState(() => loadSpeechPreferences().pinyin);
  const [counts, setCounts] = useState({ reviewed: 0, again: 0 });
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState("");
  const locked = useRef(false);

  const saved = new Set(state.cards.map(word => word.hanzi));
  const words = [...new Map([...catalog, ...state.cards].map(word => [word.hanzi, word])).values()];
  const isDue = (hanzi: string) => {
    const review = state.reviews[hanzi];
    if (!review) return saved.has(hanzi) ? true : false;
    return new Date(review.due).getTime() <= now;
  };
  const dueTotal = words.filter(word => isDue(word.hanzi)).length;
  const term = normalizeLookup(query.trim());
  const pool = words.filter(word => {
    if (level && word.hskLevel !== level) return false;
    const reviewed = Boolean(state.reviews[word.hanzi]);
    if (poolMode === "review" && !isDue(word.hanzi)) return false;
    if (filter === "saved" && !saved.has(word.hanzi)) return false;
    if (filter === "new" && reviewed) return false;
    if (filter === "studying" && (!reviewed || isDue(word.hanzi))) return false;
    if (filter === "hard" && (state.reviews[word.hanzi]?.lapses ?? 0) === 0) return false;
    if (filter === "confusable" && !falseFriends[word.hanzi]) return false;
    if (category && vocabularyContext(word.hanzi)?.category !== category) return false;
    return !term || [word.hanzi, word.pinyin, word.meaningVi, hanVietFor(word.hanzi, readings)]
      .some(value => normalizeLookup(value).includes(term));
  });
  const current = pool.find(word => word.hanzi === selected) ?? pool[0];
  const showing = Boolean(current && current.hanzi === answer);
  const sino = current && hanVietFor(current.hanzi, readings);
  const context = current && vocabularyContext(current.hanzi);
  const chunk = context?.chunk ?? current?.hanzi;
  const pronunciation = chunk && chunk !== current?.hanzi ? pinyin(chunk) : current?.pinyin;

  useEffect(() => {
    let live = true;
    void loadP6Data<Record<string, string>>("han-viet.json").then(data => { if (live) setReadings(data); }).catch(() => {});
    return () => { live = false; };
  }, []);

  function flip() {
    if (!current) return;
    locked.current = false;
    setMeaning(undefined);
    setAnswer(current.hanzi);
  }

  function grade(value: ReviewGrade, reviewedAt: number) {
    if (!current || !showing || locked.current) return;
    locked.current = true;
    if (!recordReview(current.hanzi, value)) {
      locked.current = false;
      setError("Chưa lưu được lượt ôn trên thiết bị. Thử lại.");
      return;
    }
    setError("");
    setCounts(previous => ({ reviewed: previous.reviewed + 1, again: previous.again + Number(value === "again") }));
    setNow(reviewedAt);
    const index = pool.findIndex(word => word.hanzi === current.hanzi);
    setSelected(pool[(index + 1) % pool.length]?.hanzi ?? "");
    setAnswer(undefined);
  }

  const shortcuts = useEffectEvent((event: KeyboardEvent, reviewedAt: number) => {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey ||
        (event.target instanceof HTMLElement && (event.target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A"].includes(event.target.tagName)))) return;
      if (event.code === "Space" && current && !showing) {
        event.preventDefault();
        locked.current = false;
        setMeaning(undefined);
        setAnswer(current.hanzi);
      }
      const rating = /^[1-4]$/.test(event.key) ? reviewGrades[Number(event.key) - 1] : undefined;
      if (rating && showing) {
        event.preventDefault();
        grade(rating, reviewedAt);
      }
  });

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => shortcuts(event, Date.now());
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  function resetCard() {
    setAnswer(undefined);
    setSelected("");
    setNow(Date.now());
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-bold text-primary">Flashcard từ vựng</h1>
          <div className="flex flex-wrap gap-3 text-sm">
            <Link className="underline" href="/curriculum">Danh sách chuẩn HSK</Link>
            <Link className="underline" href="/dictionary">Tra từ điển</Link>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant={poolMode === "learn" ? "primary" : "outline"} onClick={() => { setPoolMode("learn"); setFilter("all"); resetCard(); }}>Từ cần học</Button>
          <Button variant={poolMode === "review" ? "primary" : "outline"} onClick={() => { setPoolMode("review"); setFilter("all"); resetCard(); }}>Ôn hôm nay · {dueTotal}</Button>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">Tìm từ
            <input className="rounded-md border border-border bg-card p-2" value={query} onChange={event => { setQuery(event.target.value); resetCard(); }}
              placeholder="Hán tự, pinyin, nghĩa hoặc Hán Việt" />
          </label>
          <label className="grid gap-1 text-sm">Cấp
            <select className="rounded-md border border-border bg-card p-2" value={level} onChange={event => { setLevel(Number(event.target.value)); resetCard(); }}>
              <option value={0}>Tất cả</option>
              {[...new Set(words.map(word => word.hskLevel))].sort((a, b) => a - b).map(value => <option value={value} key={value}>HSK {value}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-sm">Bộ thẻ
            <select className="rounded-md border border-border bg-card p-2" value={filter} onChange={event => { setFilter(event.target.value); resetCard(); }}>
              <option value="all">Tất cả</option><option value="new">Từ mới</option><option value="studying">Đang ôn, chưa đến hạn</option><option value="saved">Đã lưu</option><option value="hard">Từ khó</option><option value="confusable">Dễ nhầm Hán-Việt</option>
            </select>
          </label>
          <label className="grid gap-1 text-sm">Chủ đề
            <select className="rounded-md border border-border bg-card p-2" value={category} onChange={event => { setCategory(event.target.value); resetCard(); }}>
              <option value="">Tất cả</option>
              {Object.entries(CATEGORY_LABELS).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-sm">Chiều thẻ
            <select className="rounded-md border border-border bg-card p-2" value={direction} onChange={event => { setDirection(event.target.value); resetCard(); }}>
              <option value="han">Hán → Việt</option><option value="vi">Việt → Hán</option><option value="audio">Nghe → đoán</option>
            </select>
          </label>
        </div>
        <p className="text-sm text-muted-foreground">{pool.length} từ · {counts.reviewed} đã ôn · {counts.again} cần ôn lại</p>
      </header>
      {current ? (
        <section className="space-y-4 rounded-2xl border border-border bg-card p-5 text-center">
          {!showing && direction === "vi" && <p className="text-2xl font-semibold">{current.meaningVi}</p>}
          {(showing || direction === "han") && <p lang="zh-CN" className="hanzi text-5xl font-bold">{context?.cue && <span aria-hidden="true">{context.cue} </span>}{chunk}</p>}
          {!showing && direction === "han" && (
            <label className="text-sm"><input type="checkbox" checked={showPinyin} onChange={event => setShowPinyin(event.target.checked)} /> Hiện pinyin</label>
          )}
          {(showing || direction === "han" && showPinyin) && <p>{pronunciation}</p>}
          <div className="flex flex-wrap justify-center gap-2">
            {(showing || direction !== "vi") && <Button variant="outline" onClick={() => void speakChinese(current.hanzi, 0.85)}>Nghe từ</Button>}
            {showing && chunk && chunk !== current.hanzi && <Button variant="outline" onClick={() => void speakChinese(chunk, 0.85)}>Nghe cụm</Button>}
            {!showing && <Button onClick={flip}>Lật thẻ</Button>}
          </div>
          {showing && <>
            {context?.examples.map(example => <div key={example.chinese} className="space-y-1">
              <p lang="zh-CN" className="hanzi">{example.chinese}</p><p>{example.pinyin}</p>
              {(meaning === current.hanzi || direction === "vi") && <p>{example.vietnamese}</p>}
              <Button variant="outline" size="sm" onClick={() => void speakChinese(example.chinese, 0.85)}>Nghe câu</Button>
            </div>)}
            {chunk !== current.hanzi && <p lang="zh-CN" className="hanzi font-semibold">{current.hanzi} · {current.pinyin}</p>}
            {direction !== "vi" && meaning !== current.hanzi
              ? <Button variant="outline" size="sm" onClick={() => setMeaning(current.hanzi)}>Hiện nghĩa tiếng Việt</Button>
              : <p className="text-xl font-semibold">{current.meaningVi}</p>}
            {sino && <p>Âm Hán-Việt {sino}</p>}
            {meaning === current.hanzi && falseFriends[current.hanzi] && <p className="text-sm">{falseFriends[current.hanzi]}</p>}
            <div className="flex flex-wrap items-center justify-center gap-3 text-sm">
              {[...new Set(Array.from(current.hanzi).filter(char => /\p{Script=Han}/u.test(char)))].map(char =>
                <Link key={char} className="underline" href={`/writing?lesson=${encodeURIComponent(char)}`}>Viết {char}</Link>)}
              <Button variant="outline" size="sm" disabled={saved.has(current.hanzi)} onClick={() => saveCard(current)}>Lưu từ</Button>
              <Link className="underline" href={`/tutor?kind=vocab&lesson=${encodeURIComponent(current.hanzi)}`}>Hỏi về từ này</Link>
              <Link className="underline" href={`/dictionary?q=${encodeURIComponent(current.hanzi)}`}>Tra từ</Link>
            </div>
            <ResourceMenu key={current.hanzi} word={current.hanzi} label="Nghe người thật nói từ này / Tra thêm" />
            <p className="text-sm text-muted-foreground">Nói to từ hoặc cụm từ trước khi tự chấm.</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {reviewGrades.map(value => {
                const review = state.reviews[current.hanzi];
                const intervals = getNextIntervals(review, now);
                return <Button key={value} variant="outline" className="h-auto min-h-12 flex-col py-2" onClick={() => grade(value, Date.now())}>
                  {gradeLabel[value]} <span className="text-xs text-muted-foreground">{intervals[value]}</span>
                </Button>;
              })}
            </div>
          </>}
        </section>
      ) : (
        <section className="rounded-xl border border-border p-5">
          <p>{poolMode === "review" ? "Không còn thẻ đến hạn trong bộ lọc." : "Không tìm thấy từ phù hợp."}</p>
          <Link href="/dashboard" className="underline">Về Học tiếp</Link>
        </section>
      )}
      <DeckTransfer cards={state.cards} />
      {error && <p role="alert">{error}</p>}
      {pendingCount > 0 && <p role="status">{pendingCount} thao tác đang chờ đồng bộ.</p>}
      {syncFailed && <Button variant="outline" disabled={syncing} onClick={() => void syncNow()}>Thử đồng bộ lại</Button>}
    </div>
  );
}
