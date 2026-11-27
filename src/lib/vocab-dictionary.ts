import { convert } from "pinyin-pro";
import { SINO_VIETNAMESE, findSinoVietnamese } from "./content/sino-vietnamese";
import { VOCAB, type VocabEntry } from "./content/vocab";

const catalog = new Map([...SINO_VIETNAMESE, ...VOCAB].map(word => [word.hanzi, word]));
const assets = new Map<string, Promise<unknown>>();
export const P6_DATA_CACHE = "chinese-compass-p6-data-v1";
const extraReadings: Record<string, string> = { 电: "điện", 電: "điện" };

export function loadP6Data<T>(name: string): Promise<T> {
  if (!assets.has(name)) {
    const path = `/p6/${name}.gz`;
    const pending = (async () => {
      const cached = typeof caches === "undefined" ? undefined :
        await caches.open(P6_DATA_CACHE).then(cache => cache.match(path)).catch(() => undefined);
      const response = cached ?? await fetch(path);
      if (!response.ok || !response.body) throw new Error("Không tải được học liệu.");
      const stream = response.body.pipeThrough(new DecompressionStream("gzip"));
      const unpacked = new Response(stream);
      return name.endsWith(".json") ? unpacked.json() : unpacked.text();
    })().catch(error => {
      assets.delete(name);
      throw error;
    });
    assets.set(name, pending);
  }
  return assets.get(name) as Promise<T>;
}

export function normalizeLookup(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/u\u0308/g, "v")
    .replace(/\p{M}/gu, "").replace(/đ/g, "d").replace(/[\s'’-]+/g, "");
}

export function hanVietFor(hanzi: string, readings: Record<string, string>) {
  const curated = findSinoVietnamese(hanzi)?.hanViet;
  if (curated) return curated;
  const values = Array.from(hanzi, char => readings[char] ?? extraReadings[char]);
  return values.every(Boolean) ? values.join(" ") : "";
}

export const falseFriends: Record<string, string> = {
  方便: "Âm Hán-Việt là phương tiện. Trong tiếng Trung, từ này thường có nghĩa là thuận tiện hoặc tiện.",
  爱人: "Âm Hán-Việt là ái nhân. Từ này thường chỉ vợ hoặc chồng trong tiếng Trung đại lục.",
  手纸: "Âm Hán-Việt là thủ chỉ. Trong tiếng Trung, từ này có nghĩa là giấy vệ sinh.",
};

export type CharacterInfo = Record<string, [radical: string, decomposition: string]>;

export function characterParts(decomposition: string) {
  return [...new Set(Array.from(decomposition).filter(char => /\p{Script=Han}/u.test(char)))];
}

type DictionaryHit = VocabEntry & { traditional?: string; hanViet: string; glossEn?: string };
type CedictRow = [traditional: string, simplified: string, pronunciation: string, key: string, definition: string];
let indexedSource = "";
let indexedRows: CedictRow[] = [];

function indexCedict(source: string) {
  if (source === indexedSource) return indexedRows;
  const rows: CedictRow[] = [];
  for (const line of source.split("\n")) {
    const match = /^(\S+) (\S+) \[+([^\]]+)\]+ \/(.+)\/\s*$/.exec(line);
    if (!match) continue;
    const [, traditional, simplified, rawPronunciation, definition] = match;
    const pronunciation = rawPronunciation.replace(/u:/gi, "ü");
    const key = normalizeLookup(pronunciation).replace(/[0-5]/g, "");
    rows.push([traditional, simplified, pronunciation, key, definition]);
  }
  indexedSource = source;
  indexedRows = rows;
  return rows;
}

export function searchDictionary(query: string, cedict: string, readings: Record<string, string>, saved: VocabEntry[]) {
  const term = normalizeLookup(query).replace(/[0-5]/g, "");
  if (!term) return [];
  const local = new Map(catalog);
  for (const word of saved) local.set(word.hanzi, word);
  const hits = new Map<string, { rank: number; entry: DictionaryHit }>();
  function offer(word: VocabEntry, fields: string[], traditional?: string, glossEn?: string) {
    const hanViet = hanVietFor(word.hanzi, readings);
    const keys = [...fields, normalizeLookup(hanViet)];
    const rank = keys.includes(term) ? 0 : keys.some(key => key.startsWith(term)) ? 1 : 2;
    if (rank === 2 && !keys.some(key => key.includes(term))) return;
    const old = hits.get(word.hanzi);
    if (!old || rank < old.rank || (rank === old.rank && !old.entry.traditional && traditional)) {
      hits.set(word.hanzi, { rank, entry: { ...word, traditional, hanViet, glossEn } });
    }
  }
  for (const word of local.values()) {
    offer(word, [word.hanzi, normalizeLookup(word.pinyin), normalizeLookup(word.meaningVi)]);
  }
  const hanQuery = /\p{Script=Han}/u.test(term);
  for (const [traditional, hanzi, pronunciation, key, definition] of indexCedict(cedict)) {
    if (!(hanQuery ? traditional.includes(term) || hanzi.includes(term) : key.startsWith(term)) && !hits.has(hanzi)) continue;
    const known = local.get(hanzi);
    const glossEn = definition.replaceAll("/", " · ");
    const word = known ?? { hanzi, pinyin: pronunciation, meaningVi: "", hskLevel: 0 };
    offer(word, [hanzi, traditional, key, normalizeLookup(word.meaningVi)], traditional, glossEn);
  }
  return [...hits.values()].sort((a, b) => a.rank - b.rank ||
    Number(Boolean(b.entry.meaningVi)) - Number(Boolean(a.entry.meaningVi)) ||
    a.entry.hanzi.length - b.entry.hanzi.length).slice(0, 24)
    .map(({ entry }) => entry.hskLevel ? entry : { ...entry, pinyin: convert(entry.pinyin) });
}
