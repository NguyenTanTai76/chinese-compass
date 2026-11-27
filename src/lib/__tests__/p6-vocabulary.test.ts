import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "vitest";
import { gunzipSync } from "node:zlib";
import { exportAnkiText, parseAnkiText } from "../anki-text";
import { recognizeCharacter, type Stroke } from "../handwriting";
import { hanVietFor, searchDictionary } from "../vocab-dictionary";

function load(asset: string) {
  return gunzipSync(readFileSync(`public/p6/${asset}.gz`)).toString("utf8");
}

test("finds a curriculum entry by either script, pinyin, Vietnamese or Han-Viet", () => {
  const cedict = load("cedict.txt");
  const readings = JSON.parse(load("han-viet.json")) as Record<string, string>;
  for (const query of ["学校", "學校", "xue xiao", "xue2 xiao4", "truong hoc", "hoc hieu"]) {
    const [school] = searchDictionary(query, cedict, readings, []);
    assert.equal(school.hanzi, "学校", query);
    assert.equal(school.traditional, "學校", query);
    assert.equal(school.meaningVi, "Trường học", query);
  }
  assert.equal(searchDictionary("龍舟", cedict, readings, [])[0].hanzi, "龙舟");
  assert.equal(hanVietFor("电脑", readings), "điện não");
}, 20_000);

test("handwriting ranking is invariant to position and scale", () => {
  const models = JSON.parse(load("draw-3.json")) as Record<string, Stroke[]>;
  const strokes = models["山"].map(stroke => stroke.map(([x, y]) => [x / 3 + 30, -y / 3 + 50] as const));
  assert.equal(recognizeCharacter(strokes, models)[0], "山");
});

test("Anki and CSV exports preserve quotes, newlines and Unicode on reimport", () => {
  const cards = [{ hanzi: "山", meaningVi: 'Núi, "đỉnh"\nDanh từ', pinyin: "shān", hskLevel: 3 }];
  for (const format of ["anki", "csv"] as const) {
    assert.deepEqual(parseAnkiText(exportAnkiText(cards, format)), { cards, skipped: 0 });
  }
  const basic = parseAnkiText("#separator:tab\n#tags column:3\n学校\tTrường học\thsk\n学校\tTrường học\thsk\n");
  assert.equal(basic.cards.length, 1);
  assert.equal(basic.cards[0].pinyin, "xué xiào");
  assert.equal(basic.skipped, 1);
});
