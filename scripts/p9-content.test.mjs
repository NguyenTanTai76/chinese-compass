import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { auditDraft, buildLexicon, canonicalPinyin, checkVocabulary, parseStandard } from "./p9-content-lib.mjs";

const read = path => readFileSync(new URL("../data/p9/" + path, import.meta.url), "utf8");
const words = parseStandard(read("wordlist.txt"));
const lexicon = buildLexicon(words);

test("the transcription matches the word and character counts for GF0025-2021", () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map(rank => words.filter(entry => entry.level === rank).length),
    [500, 772, 973, 1000, 1071, 1140, 5636]);
  assert.equal(parseStandard(read("charlist.txt")).length, 3000);
  assert.equal(lexicon.get("爸"), 1);
});

test("longer known words retain their level and unknown Han tokens remain in the denominator", () => {
  const tokens = new Map([["我", 1], ["爱", 1], ["大", 1], ["学生", 1], ["大学生", 3]]);
  const check = checkVocabulary("我爱大学生。龘", 1, tokens);
  assert.equal(check.total, 4);
  assert.deepEqual(check.terms, [{ word: "大学生", level: 3, count: 1 }, { word: "龘", level: null, count: 1 }]);
  assert.equal(checkVocabulary("Vietnamese only", 1, tokens).rate, null);
});

test("all bundled drafts pass validation, while incorrect pinyin and duplicates do not", () => {
  const drafts = JSON.parse(read("draft-samples.json"));
  assert.equal(drafts.length, 3);
  for (const draft of drafts) {
    const reviewed = auditDraft(draft, lexicon);
    assert.equal(reviewed.accepted, true, JSON.stringify(reviewed.issues));
    assert.equal(reviewed.coverage.outside, 0);
    assert.equal(reviewed.reviewed, false);
  }
  const line = { zh: "你好。", vi: "Xin chào.", pinyin: canonicalPinyin("你好。") };
  assert.equal(auditDraft({ ...drafts[0], lines: [line, line] }, lexicon).accepted, false);
  assert.equal(auditDraft({ ...drafts[0], lines: [{ ...line, pinyin: "ni hao" }] }, lexicon).accepted, false);
  assert.equal(auditDraft({ ...drafts[0], lines: [] }, lexicon).accepted, false);
});
