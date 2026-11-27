import { createHash } from "node:crypto";
import { pinyin } from "pinyin-pro";
import { z } from "zod";

const ranks = "一二三四五六七";
const strip = value => value.normalize("NFKC").trim();
const hanPattern = /^\p{Script=Han}+$/u;

export function parseStandard(source) {
  const entries = [];
  let level = 0;
  for (const raw of source.split(/\r?\n/)) {
    const line = strip(raw);
    if (/^[一二三四五六七].*级(?:词汇|汉字)表$/.test(line)) {
      level = ranks.indexOf(line[0]) + 1;
      continue;
    }
    if (/手写字表$/.test(line)) {
      level = 0;
      continue;
    }
    const match = /^(\d+)\s+(.+)$/.exec(line);
    if (!level || !match) continue;
    const variants = new Set();
    for (const spelling of match[2].split("|")) {
      // OCR entries can contain a part-of-speech annotation, a sample, or an
      // optional character such as 有(一)些. Keep the surface form and optional form.
      const clean = spelling.replace(/\([^)]*\)/g, "").trim();
      if (hanPattern.test(clean)) variants.add(clean);
      if (/^\p{Script=Han}+\(\p{Script=Han}\)\p{Script=Han}+$/u.test(spelling)) {
        variants.add(spelling.replace(/[()]/g, ""));
      }
    }
    entries.push({ level, number: Number(match[1]), label: match[2], variants: [...variants] });
  }
  return entries;
}

export function buildLexicon(entries) {
  const words = new Map();
  for (const { level, variants } of entries) {
    for (const word of variants) words.set(word, Math.min(level, words.get(word) ?? level));
  }
  return words;
}

export function checkVocabulary(text, level, words) {
  let total = 0;
  let outside = 0;
  const terms = new Map();
  const maxLength = Math.min(16, Math.max(1, ...[...words.keys()].map(word => Array.from(word).length)));
  for (const run of strip(text).match(/\p{Script=Han}+/gu) ?? []) {
    const chars = Array.from(run);
    for (let start = 0; start < chars.length;) {
      let length = Math.min(maxLength, chars.length - start);
      while (length > 1 && !words.has(chars.slice(start, start + length).join(""))) length--;
      const token = chars.slice(start, start + length).join("");
      const rank = words.get(token);
      if (!rank || rank > level) {
        outside++;
        terms.set(token, { word: token, level: rank ?? null, count: (terms.get(token)?.count ?? 0) + 1 });
      }
      total++;
      start += length;
    }
  }
  return { total, outside, rate: total ? outside / total : null, terms: [...terms.values()] };
}

const line = z.string().trim().min(1).max(300);
export const draftSchema = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9-]{1,70}$/),
  level: z.number().int().min(1).max(9),
  kind: z.enum(["example", "dialogue", "reading", "dictation", "quiz", "writing", "mock"]),
  title: line,
  lines: z.array(z.object({
    zh: line.regex(/\p{Script=Han}/u),
    vi: line,
    pinyin: line,
  }).strict()).min(1).max(20),
}).strict();

export function canonicalPinyin(text) {
  return pinyin(text, { toneSandhi: false, nonZh: "removed" });
}

function normalizedPinyin(value) {
  return value.toLowerCase().normalize("NFC").replace(/[\p{P}\s]/gu, "");
}

export function fingerprint(value) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 20);
}

export function auditDraft(draft, lexicon) {
  const parsed = draftSchema.safeParse(draft);
  if (!parsed.success) return { accepted: false, issues: parsed.error.issues.map(item => ({
    path: item.path.join("."), message: item.message,
  })) };
  const row = parsed.data;
  const coverage = checkVocabulary(row.lines.map(item => item.zh).join("。"), row.level, lexicon);
  const issues = [];
  if (coverage.rate === null || coverage.rate >= 0.05) issues.push("Tỷ lệ từ ngoài cấp phải dưới 5%.");
  const seen = new Set();
  for (const item of row.lines) {
    const text = strip(item.zh).replace(/[\p{P}\s]/gu, "");
    if (seen.has(text)) issues.push(`Câu trùng: ${item.zh}`);
    seen.add(text);
    if (normalizedPinyin(item.pinyin) !== normalizedPinyin(canonicalPinyin(item.zh))) issues.push(`Đối chiếu pinyin: ${item.zh}`);
    if (/<(?:script|iframe)\b|https?:\/\/|[\x00-\x08\x0B-\x1F]/i.test(Object.values(item).join(" "))) issues.push("Có URL, mã nhúng hoặc ký tự điều khiển.");
  }
  return { accepted: !issues.length, content: row, fingerprint: fingerprint(row), coverage, issues, reviewed: false };
}
