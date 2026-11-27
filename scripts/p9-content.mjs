import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { auditDraft, buildLexicon, canonicalPinyin, checkVocabulary, fingerprint, parseStandard } from "./p9-content-lib.mjs";

registerHooks({
  resolve(specifier, context, next) {
    if (["./graded-reading", "./p9-reading"].includes(specifier) && context.parentURL?.endsWith("/content/reading.ts")) {
      return next(`${specifier}.ts`, context);
    }
    return next(specifier, context);
  },
});
const root = new URL("../", import.meta.url);
const read = path => readFileSync(new URL(path, root), "utf8").replace(/^\uFEFF/, "");
const contents = path => JSON.parse(read(path));
const entries = parseStandard(read("data/p9/wordlist.txt"));
const characters = parseStandard(read("data/p9/charlist.txt"));
const lexicon = buildLexicon(entries);
const version = "gf0025-2021-p9-v1";
const [command = "report", ...args] = process.argv.slice(2);

function promptFor(level) {
  if (!Number.isInteger(level) || level < 1 || level > 9) throw new Error("Chọn HSK 1–9.");
  const words = [...lexicon].filter(([, band]) => band <= level).map(([word]) => word);
  return `Biên soạn tài liệu học tiếng Trung gốc cho người Việt, HSK ${level} theo GF0025-2021.
Chỉ dùng từ trong danh sách cuối yêu cầu. Tránh chép giáo trình hoặc đề thi chính thức.
Trả về một mảng JSON. Mỗi mục có dạng {"id":"ten-duy-nhat","level":${level},"kind":"reading","title":"Tiêu đề Việt","lines":[{"zh":"Câu Hán","vi":"Dịch Việt","pinyin":"pinyin có dấu, thanh gốc"}]}.
kind nhận example, dialogue, reading, dictation, quiz, writing hoặc mock. Mỗi mục có 1–20 dòng.
Dùng dấu thanh từ điển. Nếu dùng 一, 不 hoặc hai thanh ba liền nhau, giữ thanh gốc trong pinyin.
Từ được phép: ${words.join(" ")}`;
}

if (command === "prompt") {
  console.log(promptFor(Number(args[0])));
} else if (command === "generate") {
  const level = Number(args[0]);
  const count = Number(args[1] ?? 3);
  const key = process.env.GROQ_API_KEY;
  const model = process.env.P9_GROQ_MODEL;
  if (!key || !model || !Number.isInteger(count) || count < 1 || count > 6) {
    throw new Error("Cần GROQ_API_KEY, P9_GROQ_MODEL và số mục từ 1 đến 6.");
  }
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model, response_format: { type: "json_object" },
      messages: [{ role: "user", content: `${promptFor(level)}\nSinh ${count} mục. Đặt mảng trong đối tượng JSON {"items":[...]}.` }] }),
    signal: AbortSignal.timeout(60_000),
    redirect: "error",
  });
  if (!response.ok) throw new Error(`Groq trả HTTP ${response.status}.`);
  const responseBody = await response.json();
  const items = JSON.parse(responseBody.choices[0].message.content).items;
  if (!Array.isArray(items) || !items.length || items.length > count || items.some(item => item?.level !== level)) {
    throw new Error("Danh sách nháp sai cấp hoặc sai số lượng.");
  }
  console.log(JSON.stringify(items, null, 2));
} else if (command === "drafts") {
  if (!args[0]) throw new Error("Thiếu đường dẫn tệp JSON nháp.");
  const data = JSON.parse(readFileSync(args[0], "utf8").replace(/^\uFEFF/, ""));
  if (!Array.isArray(data)) throw new Error("Tệp nháp phải chứa một mảng JSON.");
  const ids = new Set();
  const texts = new Set();
  const audited = data.map(row => {
    const record = auditDraft(row, lexicon);
    if (!record.content) return record;
    const text = record.content.lines.map(line => line.zh.normalize("NFKC").replace(/[\p{P}\s]/gu, "")).join("|");
    if (ids.has(row.id) || texts.has(text)) {
      record.issues.push("Trùng mã hoặc nội dung trong lô.");
      record.accepted = false;
    }
    ids.add(row.id);
    texts.add(text);
    return record;
  });
  console.log(JSON.stringify({ content_version: version, items: audited }, null, 2));
  if (audited.some(row => !row.accepted)) process.exitCode = 1;
} else if (command === "report") {
  const [{ VOCAB }, { READING_PASSAGES }, { DICTATION_ITEMS }, { GRAMMAR_QUESTIONS }, { WRITING_PROMPTS }, exams] = await Promise.all([
    import("../src/lib/content/vocab.ts"), import("../src/lib/content/reading.ts"), import("../src/lib/content/dictation.ts"),
    import("../src/lib/content/grammar-questions.ts"), import("../src/lib/content/writing-prompts.ts"),
    import("../src/lib/content/hsk-mock.ts"),
  ]);
  const totals = contents("data/hsk-standard.json");
  const expected = totals.levels.slice(0, 7);
  const packaged = contents("src/lib/content/study-audio.json");
  const hasAudio = (key, text) => packaged[key]?.text === text && existsSync(new URL(`public/p8/${key}.mp3`, root));
  const corpus = [
    ...READING_PASSAGES.map(row => ({ id: row.id, kind: "reading", level: row.level, title: row.title, lines: row.sentences,
      audio: row.sentences.every((text, index) => hasAudio(`reading-${row.id}-${index}`, text)),
      clip: hasAudio(`reading-${row.id}-0`, row.sentences[0]) ? `/p8/reading-${row.id}-0.mp3` : null })),
    ...DICTATION_ITEMS.map(row => ({ id: row.id, kind: "dictation", level: row.level, title: row.meaningVi, lines: [row.hanzi],
      audio: hasAudio(`dictation-${row.id}`, row.hanzi), clip: hasAudio(`dictation-${row.id}`, row.hanzi) ? `/p8/dictation-${row.id}.mp3` : null, pinyin: row.pinyin })),
    ...GRAMMAR_QUESTIONS.map(row => ({ id: row.id, kind: "grammar", level: row.level, title: row.topic,
      lines: [row.sentence.replace(/_+/, () => row.options[row.answer] ?? "")] })),
    ...WRITING_PROMPTS.map(row => ({ id: row.id, kind: "writing", level: Number(row.level.match(/\d+/)?.[0]), title: row.title,
      lines: [row.instruction], auditExempt: true })),
    ...[...exams.HSK1_MOCK_QUESTIONS, ...exams.HSK2_MOCK_QUESTIONS, ...exams.HSK3_MOCK_QUESTIONS, ...exams.HSK4_MOCK_QUESTIONS]
      .map(row => ({ id: row.id, kind: "mock", level: row.level, title: row.prompt, lines: [row.hanzi ?? row.prompt] })),
  ];
  const group = new Map();
  for (const item of corpus) {
    if (!Number.isInteger(item.level)) continue;
    const key = `${item.kind}:${item.id}`;
    group.set(key, (group.get(key) ?? 0) + 1);
  }
  const vocabulary = new Map(VOCAB.map(row => [row.hanzi.normalize("NFKC"), row]));
  const characterSet = new Set(VOCAB.flatMap(row => Array.from(row.hanzi)));
  const evaluated = corpus.filter(item => Number.isInteger(item.level)).map(item => {
    const data = item.auditExempt ? { total: 0, outside: 0, rate: null, terms: [] } : checkVocabulary(item.lines.join("。"), item.level, lexicon);
    return { ...item, ...data,
      pinyinFlag: item.pinyin ? item.pinyin.normalize("NFC").replace(/[\p{P}\s]/gu, "").toLowerCase() !==
        canonicalPinyin(item.lines.join("")).normalize("NFC").replace(/[\p{P}\s]/gu, "").toLowerCase() : false,
      duplicate: group.get(`${item.kind}:${item.id}`) > 1 };
  });
  const sample = [];
  const metrics = [];
  for (const level of [1, 2, 3, 4, 5, 6, 7]) {
    const courses = evaluated.filter(row => level === 7 ? row.level >= 7 : row.level === level);
    const band = entries.filter(row => row.level === level);
    const hanziBand = characters.filter(row => row.level === level);
    const total = courses.reduce((sum, row) => sum + row.total, 0);
    const outside = courses.reduce((sum, row) => sum + row.outside, 0);
    const kinds = Object.fromEntries(["reading", "dictation", "grammar", "writing", "mock"].map(kind => {
      const records = courses.filter(row => row.kind === kind);
      return [kind, { count: records.length, audio: records.filter(row => row.audio).length }];
    }));
    metrics.push({
      level, entries: band.length, chars: hanziBand.length,
      covered: band.filter(row => row.variants.some(word => vocabulary.has(word))).length,
      coveredChars: hanziBand.filter(row => row.variants.some(word => characterSet.has(word))).length,
      unparsed: band.filter(row => !row.variants.length).length,
      levelErrors: band.filter(row => !row.variants.length || !row.variants.some(word => vocabulary.has(word))).slice(0, 25).map(row => row.label),
      totalTokens: total, outsideTokens: outside, outsideRate: total ? outside / total : null,
      checks: courses.length, auditable: courses.filter(row => row.total > 0).length,
      pinyinFlags: courses.filter(row => row.pinyinFlag).length, duplicateIds: courses.filter(row => row.duplicate).length,
      content: kinds,
    });
    const order = [...new Map(courses.map(row => [fingerprint(row), { ...row, fingerprint: fingerprint(row) }])).values()]
      .sort((a, b) => a.fingerprint.localeCompare(b.fingerprint));
    const authored = order.filter(row => row.id.startsWith("p9-"));
    sample.push(...authored, ...order.filter(row => !row.id.startsWith("p9-"))
      .slice(0, Math.max(0, Math.ceil(order.length * 0.08) - authored.length)));
  }
  const report = { content_version: version, source: totals.source_url, expected, metrics, sample };
  const catalog = entries.filter(row => row.level <= 3).map(row => {
    const known = row.variants.map(word => vocabulary.get(word)).find(Boolean);
    return { level: row.level, number: row.number, label: row.label, headword: known?.hanzi ?? row.variants[0] ?? null,
      localGloss: Boolean(known?.meaningVi) };
  });
  for (const [file, value] of [["coverage.json", report], ["catalog.json", catalog]]) {
    const path = `data/p9/${file}`;
    const output = JSON.stringify(value, null, 2) + "\n";
    if (args.includes("--check")) {
      if (read(path) !== output) throw new Error(`Cần cập nhật ${path}.`);
    } else writeFileSync(new URL(path, root), output);
  }
  console.table(metrics.map(x => ({ level: x.level, vocabulary: `${x.covered}/${x.entries}`, outside: x.outsideRate === null ? "—" : `${(x.outsideRate * 100).toFixed(2)}%` })));
} else throw new Error("Lệnh hỗ trợ: report, prompt, generate, drafts.");
