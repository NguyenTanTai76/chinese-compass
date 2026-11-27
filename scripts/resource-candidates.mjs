import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
const [{ VOCAB }, { buildResourceLinks }] = await Promise.all([
  import("../src/lib/content/vocab.ts"),
  import("../src/lib/resources/model.ts"),
]);

const seed = JSON.parse(readFileSync(new URL("../src/lib/resources/seed.json", import.meta.url), "utf8"));
const known = new Set(seed.flatMap(row => row.resource_links.filter(link => link.target_type === "word").map(link => link.target_key)));
const dictionary = new Set();
const cedict = gunzipSync(readFileSync(new URL("../public/p6/cedict.txt.gz", import.meta.url))).toString("utf8");
for (const line of cedict.split("\n")) {
  const row = /^(\S+) (\S+) \[/.exec(line);
  if (row) {
    dictionary.add(row[1]);
    dictionary.add(row[2]);
  }
}
const words = new Map();
for (const word of VOCAB.filter(row => row.hskLevel <= 2)) {
  if (!words.has(word.hanzi)) words.set(word.hanzi, word);
}
const candidates = [];
for (const word of words.values()) {
  if (known.has(word.hanzi) || !dictionary.has(word.hanzi)) continue;
  const link = buildResourceLinks(word.hanzi, { pinyin: word.pinyin, level: word.hskLevel }).find(row => row.provider === "mdbg");
  if (link) candidates.push({
    provider: "mdbg", url: link.url, title: `${word.hanzi} - MDBG`, level: word.hskLevel,
    type: "reference", lang: "zh", skill: "vocabulary", attribution: "MDBG / CC-CEDICT",
    license_terms: "https://www.mdbg.net/chinese/dictionary?page=about", published: false,
    status: "pending", verified_at: null,
    resource_links: [{ target_type: "word", target_key: word.hanzi }],
  });
}

const [amountArg, offsetArg] = process.argv.slice(2);
const amount = Number(amountArg ?? 0);
const offset = Number(offsetArg ?? 0);
if (!Number.isInteger(amount) || amount < 0 || !Number.isInteger(offset) || offset < 0) {
  throw new Error("Usage: node --experimental-strip-types scripts/resource-candidates.mjs [amount] [offset]");
}
if (!amount) {
  console.log(JSON.stringify({ total: words.size, verified_seed: known.size, candidates: candidates.length }));
} else {
  for (const row of candidates.slice(offset, offset + amount)) {
    console.log(JSON.stringify(row));
  }
}
