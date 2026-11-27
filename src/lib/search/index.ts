import type { VocabEntry } from "@/lib/content/vocab";
import type { Phrase } from "@/lib/content/phrases";
import type { GrammarQuestion } from "@/lib/content/grammar-questions";
import type { ReadingPassage } from "@/lib/content/reading";

export type SearchResult =
  | { type: "vocab"; id: string; title: string; subtitle: string; href: string; hanzi: string; pinyin: string; meaningVi: string; hskLevel: number; searchText: string }
  | { type: "phrase"; id: string; title: string; subtitle: string; href: string; vietnamese: string; chinese: string; pinyin: string; category: string; searchText: string }
  | { type: "grammar"; id: string; title: string; subtitle: string; href: string; level: number; topic: string; searchText: string }
  | { type: "reading"; id: string; title: string; subtitle: string; href: string; level: number; wordCount: number; searchText: string }
  | { type: "nav"; id: string; title: string; subtitle: string; href: string; icon: string; searchText: string };

function normalize(str: string): string {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function buildVocabIndex(vocab: VocabEntry[]) {
  return vocab.map((v) => ({
    type: "vocab" as const,
    id: v.hanzi,
    title: v.hanzi,
    subtitle: `${v.pinyin} — ${v.meaningVi}`,
    href: `/vocab?search=${encodeURIComponent(v.hanzi)}`,
    hanzi: v.hanzi,
    pinyin: v.pinyin,
    meaningVi: v.meaningVi,
    hskLevel: v.hskLevel,
    searchText: normalize(`${v.hanzi} ${v.pinyin} ${v.meaningVi}`),
  }));
}

function buildPhraseIndex(phrases: Phrase[]) {
  return phrases.map((p) => ({
    type: "phrase" as const,
    id: p.chinese,
    title: p.chinese,
    subtitle: `${p.pinyin} — ${p.vietnamese}`,
    href: `/reflex?search=${encodeURIComponent(p.chinese)}`,
    vietnamese: p.vietnamese,
    chinese: p.chinese,
    pinyin: p.pinyin,
    category: p.category,
    searchText: normalize(`${p.chinese} ${p.pinyin} ${p.vietnamese} ${p.category}`),
  }));
}

function buildGrammarIndex(grammar: GrammarQuestion[]) {
  return grammar.map((g) => ({
    type: "grammar" as const,
    id: g.id,
    title: g.sentence.replace("___", "___"),
    subtitle: `Cấp ${g.level} • ${g.topic} • ${g.hintVi}`,
    href: `/grammar?search=${encodeURIComponent(g.id)}`,
    level: g.level,
    topic: g.topic,
    searchText: normalize(`${g.sentence} ${g.hintVi} ${g.topic} ${g.explanation}`),
  }));
}

function buildReadingIndex(readings: ReadingPassage[]) {
  return readings.map((r) => ({
    type: "reading" as const,
    id: r.title,
    title: r.title,
    subtitle: `Cấp ${r.level} • ${r.wordCount} từ`,
    href: `/reading?search=${encodeURIComponent(r.title)}`,
    level: r.level,
    wordCount: r.wordCount,
    searchText: normalize(`${r.title} ${r.sentences.join(" ")}`),
  }));
}

const NAV_ITEMS: SearchResult[] = [
  { type: "nav", id: "dashboard", title: "Trang chủ / Dashboard", subtitle: "Tổng quan tiến độ, XP, streak", href: "/dashboard", icon: "home", searchText: "dashboard trang chủ tổng quan tiến độ xp streak" },
  { type: "nav", id: "today", title: "Hôm nay", subtitle: "Bài học hôm nay, 1 chạm bắt đầu", href: "/today", icon: "calendar", searchText: "hôm nay bài học bắt đầu" },
  { type: "nav", id: "vocab", title: "Từ vựng / Flashcard", subtitle: "Ôn tập SM-2/FSRS, lọc HSK", href: "/vocab", icon: "book-open", searchText: "từ vựng flashcard ôn tập sm2 fsrs hsk" },
  { type: "nav", id: "speaking", title: "Speaking Gym", subtitle: "Reflex, Shadowing, Picture Talk, AI", href: "/speaking", icon: "mic", searchText: "speaking gym reflex shadowing picture talk ai" },
  { type: "nav", id: "grammar", title: "Ngữ pháp", subtitle: "Bài học, Quiz, Grammar Wiki Việt", href: "/grammar", icon: "file-text", searchText: "ngữ pháp bài học quiz grammar wiki" },
  { type: "nav", id: "reading", title: "Đọc hiểu", subtitle: "Bài đọc phân cấp, karaoke, tra từ", href: "/reading", icon: "book", searchText: "đọc hiểu bài đọc phân cấp karaoke tra từ" },
  { type: "nav", id: "writing", title: "Viết chữ Hán", subtitle: "Thứ tự nét, Hanzi Writer, bài viết", href: "/writing", icon: "pen-tool", searchText: "viết chữ hán thứ tự nét hanzi writer" },
  { type: "nav", id: "pinyin", title: "Phát âm / Pinyin", subtitle: "Bảng âm, Tone Trainer, Minimal pairs", href: "/pinyin", icon: "volume-2", searchText: "phát âm pinyin bảng âm tone trainer minimal pairs" },
  { type: "nav", id: "dictation", title: "Nghe chép", subtitle: "Dictation HSK 1-2", href: "/dictation", icon: "headphones", searchText: "nghe chép dictation hsk" },
  { type: "nav", id: "reflex", title: "Phản xạ Việt→Trung", subtitle: "80 câu, STT, chấm điểm", href: "/reflex", icon: "zap", searchText: "phản xạ việt trung câu stt chấm điểm" },
  { type: "nav", id: "hsk-mock", title: "Thi thử HSK / HSKK / TOCFL", subtitle: "Đề mô phỏng, rubric, chứng chỉ", href: "/hsk-mock", icon: "award", searchText: "thi thử hsk hskk tocfl đề mô phỏng rubric chứng chỉ" },
  { type: "nav", id: "roadmap", title: "Lộ trình HSK 1-9", subtitle: "Mục tiêu, bài học, kiểm tra, coverage", href: "/roadmap", icon: "map", searchText: "lộ trình hsk mục tiêu bài học kiểm tra coverage" },
  { type: "nav", id: "settings", title: "Cài đặt & Tài khoản", subtitle: "Hồ sơ, export, xóa tài khoản, chuẩn thi", href: "/settings", icon: "settings", searchText: "cài đặt tài khoản hồ sơ export xóa chuẩn thi" },
  { type: "nav", id: "tutor", title: "AI Tutor", subtitle: "Chat, giải thích, sửa câu, nhập vai", href: "/tutor", icon: "bot", searchText: "ai tutor chat giải thích sửa câu nhập vai" },
];

export function buildSearchIndex(
  vocab: VocabEntry[],
  phrases: Phrase[],
  grammar: GrammarQuestion[],
  readings: ReadingPassage[]
): SearchResult[] {
  return [
    ...NAV_ITEMS,
    ...buildVocabIndex(vocab),
    ...buildPhraseIndex(phrases),
    ...buildGrammarIndex(grammar),
    ...buildReadingIndex(readings),
  ];
}

export function searchIndex(index: SearchResult[], query: string, limit = 10): SearchResult[] {
  if (!query.trim()) return [];
  const normalized = normalize(query);
  const tokens = normalized.split(" ").filter(Boolean);
  if (tokens.length === 0) return [];

  const scored = index.map((item) => {
    const text = item.searchText ?? normalize(`${item.title} ${item.subtitle}`);
    let score = 0;
    for (const token of tokens) {
      if (text.includes(token)) score += 1;
      if (normalize(item.title).includes(token)) score += 3;
      if (item.type === "vocab" && normalize(item.hanzi).includes(token)) score += 5;
      if (item.type === "phrase" && normalize(item.chinese).includes(token)) score += 5;
    }
    return { item, score };
  });

  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.item);
}