"use client";

import { useState, type FormEvent } from "react";
import { pinyin } from "pinyin-pro";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth/context";
import { grammarCards, normalizeGrammarAnswer, type GrammarCard } from "@/lib/content/grammar-wiki";
import { scheduleReview, type FSRSReviewState, type ReviewGrade } from "@/lib/progress-model";
import { useLessonAudio } from "@/lib/use-lesson-audio";

function loadReview(key: string | null): Record<string, FSRSReviewState> {
  try {
    const value = key ? JSON.parse(localStorage.getItem(key) ?? "{}") : {};
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  }
  catch { return {}; }
}

export function GrammarWiki() {
  const { user } = useAuth();
  return <Wiki key={user?.id ?? "guest"} storageKey={user ? `cc-grammar-fsrs-v1:${user.id}` : null} />;
}

function Wiki({ storageKey }: { storageKey: string | null }) {
  const [level, setLevel] = useState(0);
  const [topic, setTopic] = useState("");
  const [id, setId] = useState(grammarCards[0].id);
  const [dueOnly, setDueOnly] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [reviews, setReviews] = useState(() => loadReview(storageKey));
  const due = (card: GrammarCard) => !reviews[card.id] || Date.parse(reviews[card.id].due) <= now;
  const cards = grammarCards.filter(card => (!level || card.level === level) && (!topic || card.topic === topic) && (!dueOnly || due(card)));
  const selected = cards.find(card => card.id === id) ?? cards[0];

  function rate(card: GrammarCard, grade: ReviewGrade) {
    if (!storageKey) return false;
    try {
      const reviewedAt = Date.now();
      const previous = loadReview(storageKey);
      const next = { ...previous, [card.id]: scheduleReview(previous[card.id], grade, reviewedAt) };
      localStorage.setItem(storageKey, JSON.stringify(next));
      setReviews(next);
      setNow(reviewedAt);
      return true;
    } catch {
      return false;
    }
  }

  return <section className="space-y-4">
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <label>Cấp HSK{" "}<select className="rounded border bg-card p-2" value={level} onChange={event => setLevel(Number(event.target.value))}>
        <option value={0}>Tất cả</option>{[1, 2, 3].map(value => <option key={value} value={value}>HSK {value}</option>)}
      </select></label>
      <label>Chủ điểm{" "}<select className="rounded border bg-card p-2" value={topic} onChange={event => setTopic(event.target.value)}>
        <option value="">Tất cả</option>{[...new Set(grammarCards.map(card => card.topic))].map(value => <option key={value}>{value}</option>)}
      </select></label>
      <label><input type="checkbox" checked={dueOnly} onChange={event => { setDueOnly(event.target.checked); setNow(Date.now()); }} /> Đến hạn hoặc thẻ mới</label>
    </div>
    <div className="flex flex-wrap gap-2">
      {cards.map(card => <Button key={card.id} size="sm" variant={selected?.id === card.id ? "primary" : "outline"}
        onClick={() => setId(card.id)}>{card.title}</Button>)}
    </div>
    {selected ? <TheoryCard key={selected.id} card={selected} dueDate={reviews[selected.id]?.due}
      onRate={grade => rate(selected, grade)} /> : <p>Chưa có thẻ phù hợp với bộ lọc.</p>}
  </section>;
}

function TheoryCard({ card, dueDate, onRate }: { card: GrammarCard; dueDate?: string; onRate: (grade: ReviewGrade) => boolean }) {
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const [fill, setFill] = useState("");
  const [correction, setCorrection] = useState("");
  const [checked, setChecked] = useState(false);
  const [rating, setRating] = useState("");
  const { play, stop, playback, error } = useLessonAudio();
  const examples = [card.example, ...card.extra];
  const assembled = selected.map(index => card.tiles[index]).join("");
  const checks = [
    normalizeGrammarAnswer(assembled) === card.parts.join(""),
    normalizeGrammarAnswer(fill) === card.fill.answer,
    normalizeGrammarAnswer(correction) === card.correction.answer,
  ];

  function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setChecked(true);
  }

  return <article className="space-y-5 rounded-2xl border bg-card p-5">
    <header>
      <p className="text-xs text-muted-foreground">HSK {card.level} · {card.topic}</p>
      <h2 className="text-xl font-semibold">{card.title}</h2>
      <p className="mt-2">{card.summary}</p>
    </header>
    <dl className="space-y-2 text-sm">
      <div><dt className="font-semibold">So với tiếng Việt</dt><dd>{card.vietnamese}</dd></div>
      <div><dt className="font-semibold">Lỗi dễ mắc</dt><dd>{card.mistake}</dd></div>
    </dl>
    <table className="w-full border-collapse text-left text-sm">
      <thead><tr><th className="border-b p-2">Cấu trúc</th><th className="border-b p-2">Dùng khi</th></tr></thead>
      <tbody>{card.comparison.map(([pattern, usage]) => <tr key={pattern}>
        <th scope="row" className="border-b p-2 font-medium">{pattern}</th><td className="border-b p-2">{usage}</td>
      </tr>)}</tbody>
    </table>
    <section className="space-y-2">
      <h3 className="font-semibold">Ghép cấu trúc theo từng bước</h3>
      <svg viewBox={`0 0 ${card.parts.length * 112} 60`} className="w-full max-w-md" aria-hidden="true">
        {card.parts.map((part, index) => <g key={index}
          className={`motion-safe:transition-opacity motion-safe:duration-300 ${index <= step ? "opacity-100" : "opacity-25"}`}>
          <rect x={index * 112 + 2} y={7} width={104} height={46} rx={9} className="fill-primary/15 stroke-primary/40" />
          <text x={index * 112 + 54} y={31} textAnchor="middle" dominantBaseline="middle" fontSize={19} className="fill-foreground">{part}</text>
        </g>)}
      </svg>
      <p lang="zh" className="hanzi text-lg" aria-live="polite">{card.parts.slice(0, step + 1).join(" ")}</p>
      <Button size="sm" variant="outline" onClick={() => setStep((step + 1) % card.parts.length)}>
        {step + 1 === card.parts.length ? "Xem lại từ đầu" : "Thêm thành phần"}
      </Button>
    </section>
    <section className="space-y-2">
      <h3 className="font-semibold">Ví dụ có âm thanh</h3>
      {examples.map((example, index) => <details key={example.zh} className="rounded-lg border p-2">
        <summary lang="zh" className="hanzi cursor-pointer">{example.zh}</summary>
        <p className="text-sm text-muted-foreground">{pinyin(example.zh)}</p>
        <p>{example.vi}</p>
        <Button size="sm" variant="outline" onClick={() => playback ? stop() :
          play([{ key: `grammar-${card.id}-${index}`, text: example.zh }], 0.9)}> {playback ? "Dừng" : "Nghe ví dụ"}</Button>
      </details>)}
      {error && <p role="status" className="text-sm">{error}</p>}
    </section>
    <form className="space-y-3 border-t pt-4" onSubmit={check}>
      <h3 className="font-semibold">Luyện theo mẫu</h3>
      <p className="text-sm">Sắp xếp các cụm để diễn đạt “{card.example.vi}”</p>
      <div className="flex flex-wrap gap-2">
        {card.tiles.map((tile, index) => <Button type="button" variant="outline" size="sm" lang="zh" key={index}
          disabled={checked || selected.includes(index)} onClick={() => setSelected([...selected, index])}>{tile}</Button>)}
        <Button type="button" variant="outline" size="sm" disabled={checked || !selected.length}
          onClick={() => setSelected(selected.slice(0, -1))}>Bỏ cụm cuối</Button>
      </div>
      <p lang="zh" className="min-h-6">{assembled}</p>
      <label className="grid gap-1 text-sm">Điền vào chỗ trống
        <span>{card.fill.prompt}</span>
        <input lang="zh" disabled={checked} className="rounded border bg-background p-2" value={fill} onChange={event => setFill(event.target.value)} />
      </label>
      <label className="grid gap-1 text-sm">Sửa câu
        <span>{card.correction.prompt}</span>
        <input lang="zh" disabled={checked} className="rounded border bg-background p-2" value={correction} onChange={event => setCorrection(event.target.value)} />
      </label>
      {!checked && <Button type="submit" disabled={!selected.length || !fill.trim() || !correction.trim()}>Kiểm tra</Button>}
      {checked && <div className="space-y-2 text-sm">
        <p role="status">Khớp {checks.filter(Boolean).length}/3 đáp án mẫu.</p>
        <ol className="list-decimal space-y-1 pl-5">
          {[card.parts.join(""), card.fill.answer, card.correction.answer].map((answer, index) =>
            <li key={index}>{checks[index] ? "Đúng" : "Đáp án mẫu"} · <span lang="zh">{answer}</span></li>)}
        </ol>
        <p>{card.summary}</p>
        <Button type="button" variant="outline" size="sm" onClick={() => { setSelected([]); setFill(""); setCorrection(""); setChecked(false); }}>Làm lại</Button>
      </div>}
    </form>
    <section className="space-y-2 border-t pt-4">
      <h3 className="font-semibold">Nói thành câu</h3>
      <p>{card.speaking}</p>
      {dueDate && <p className="text-sm text-muted-foreground">Ôn lại ngày {new Date(dueDate).toLocaleDateString("vi-VN")}</p>}
      <div className="flex flex-wrap gap-2">
        {([["again", "Ôn lại"], ["hard", "Khó"], ["good", "Nhớ"], ["easy", "Dễ"]] as const).map(([value, label]) =>
          <Button key={value} variant="outline" size="sm" disabled={rating === "Đã lưu lịch ôn."}
            onClick={() => setRating(onRate(value) ? "Đã lưu lịch ôn." : "Chưa lưu được lịch ôn.")}>{label}</Button>)}
      </div>
      {rating && <p role="status" className="text-sm">{rating}</p>}
    </section>
  </article>;
}
