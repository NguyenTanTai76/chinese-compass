import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { READING_PASSAGES } from "../content/reading";
import { DICTATION_ITEMS } from "../content/dictation";
import { grammarCards, normalizeGrammarAnswer } from "../content/grammar-wiki";
import { readingTranslations } from "../content/reading-translations";
import { anchorPaper, legacyPapers, modernPapers, tocflPaper } from "../content/assessment";

const audio = JSON.parse(readFileSync("src/lib/content/study-audio.json", "utf8")) as Record<string, { text: string; voice: string }>;

test("every lesson sentence has a matching packaged clip", () => {
  const expected = new Map<string, string>();
  for (const passage of READING_PASSAGES) {
    passage.sentences.forEach((text, index) => {
      const key = `reading-${passage.id}-${index}`;
      assert.ok(!expected.has(key), key);
      expected.set(key, text);
    });
    if (readingTranslations[passage.id]) assert.equal(readingTranslations[passage.id].length, passage.sentences.length);
  }
  for (const item of DICTATION_ITEMS) expected.set(`dictation-${item.id}`, item.hanzi);
  for (const card of grammarCards) {
    [card.example, ...card.extra].forEach((example, index) => expected.set(`grammar-${card.id}-${index}`, example.zh));
  }
  for (const paper of [anchorPaper, ...legacyPapers, ...modernPapers, tocflPaper]) {
    for (const item of paper.questions) {
      if (item.part === "listening") expected.set(`assessment-${item.id}`, item.text);
    }
  }
  assert.equal(Object.keys(audio).length, expected.size);
  for (const [key, text] of expected) {
    assert.equal(audio[key]?.text, text, key);
    assert.ok(statSync(`public/p8/${key}.mp3`).size > 100, key);
  }
});

test("grammar exercise tiles assemble the stated example", () => {
  for (const card of grammarCards) {
    assert.deepEqual([...card.tiles].sort(), [...card.parts].sort());
    assert.equal(card.parts.join(""), normalizeGrammarAnswer(card.example.zh));
    assert.notEqual(card.parts.join(""), card.correction.answer);
  }
  assert.equal(normalizeGrammarAnswer(" 我 也 喜欢 喝茶。 "), "我也喜欢喝茶");
});

test("service worker serves cached audio ranges without fetching an incomplete file", async () => {
  let fetches = 0;
  const cached = new Map<string, Response>();
  const scope = {
    Response,
    self: { addEventListener: () => {} },
    caches: { open: async () => ({
      match: (url: string) => cached.get(url)?.clone(),
      put: async (url: string, response: Response) => { cached.set(url, response); },
    }) },
    fetch: async () => { fetches++; return new Response(Uint8Array.from([1, 2, 3, 4])); },
  };
  const script = readFileSync("public/sw.js", "utf8");
  const reader = runInNewContext(`${script}\nstudyAudio;`, scope) as (request: Request) => Promise<Response>;
  const file = "https://study.example/p8/clip.mp3";
  const fromSecond = await reader(new Request(file, { headers: { Range: "bytes=1-" } }));
  assert.equal(fromSecond.status, 206);
  assert.equal(fromSecond.headers.get("Content-Range"), "bytes 1-3/4");
  assert.deepEqual([...new Uint8Array(await fromSecond.arrayBuffer())], [2, 3, 4]);
  const suffix = await reader(new Request(file, { headers: { Range: "bytes=-1" } }));
  assert.deepEqual([...new Uint8Array(await suffix.arrayBuffer())], [4]);
  assert.equal(fetches, 1);
});
