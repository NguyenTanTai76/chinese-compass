import assert from "node:assert";
import { describe, test } from "node:test";
import {
  latencyBucket,
  latencyLabel,
  gradeReflex,
  xpForReflexGrade,
  nextDrill432Phase,
  DRILL_432_SECONDS,
} from "../speaking-gym";

describe("latencyBucket", () => {
  test("< 2s -> easy", () => {
    assert.strictEqual(latencyBucket(1500), "easy");
    assert.strictEqual(latencyBucket(0), "easy");
    assert.strictEqual(latencyBucket(1999), "easy");
  });
  test("2s <= ms < 4s -> good", () => {
    assert.strictEqual(latencyBucket(2000), "good");
    assert.strictEqual(latencyBucket(3999), "good");
  });
  test("4s <= ms < 6s -> hard", () => {
    assert.strictEqual(latencyBucket(4000), "hard");
    assert.strictEqual(latencyBucket(5999), "hard");
  });
  test(">= 6s -> again", () => {
    assert.strictEqual(latencyBucket(6000), "again");
    assert.strictEqual(latencyBucket(10000), "again");
  });
});

describe("latencyLabel", () => {
  test("trả về nhãn tiếng Việt không rỗng", () => {
    for (const g of ["easy", "good", "hard", "again"] as const) {
      assert.ok(typeof latencyLabel(g) === "string");
      assert.ok(latencyLabel(g).length > 0);
    }
  });
});

describe("gradeReflex", () => {
  test("dùng pheo cứu sinh -> lại bất kể latency", () => {
    assert.strictEqual(gradeReflex(500, "easy", true), "again");
    assert.strictEqual(gradeReflex(100, "easy", true), "again");
  });
  test("không lifeline: tự chấm dễ + latency nhanh -> easy", () => {
    assert.strictEqual(gradeReflex(1000, "easy", false), "easy");
  });
  test("không lifeline: latency chậm hơn tự chấm -> về lại (khắt khe hơn)", () => {
    assert.strictEqual(gradeReflex(7000, "easy", false), "again");
  });
  test("không lifeline: latency nhanh hơn tự chấm -> giữ tự chấm", () => {
    assert.strictEqual(gradeReflex(1000, "hard", false), "hard");
  });
});

describe("xpForReflexGrade", () => {
  test("easy=5, good=3, hard=1, again=0", () => {
    assert.strictEqual(xpForReflexGrade("easy"), 5);
    assert.strictEqual(xpForReflexGrade("good"), 3);
    assert.strictEqual(xpForReflexGrade("hard"), 1);
    assert.strictEqual(xpForReflexGrade("again"), 0);
  });
});

describe("nextDrill432Phase", () => {
  test("four -> three -> two -> done", () => {
    assert.strictEqual(nextDrill432Phase("four"), "three");
    assert.strictEqual(nextDrill432Phase("three"), "two");
    assert.strictEqual(nextDrill432Phase("two"), "done");
    assert.strictEqual(nextDrill432Phase("done"), "done");
  });
});

describe("DRILL_432_SECONDS", () => {
  test("giá trị 4/3/2 phút", () => {
    assert.strictEqual(DRILL_432_SECONDS.four, 240);
    assert.strictEqual(DRILL_432_SECONDS.three, 180);
    assert.strictEqual(DRILL_432_SECONDS.two, 120);
    assert.strictEqual(DRILL_432_SECONDS.done, 0);
  });
});
