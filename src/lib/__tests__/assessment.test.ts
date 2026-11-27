import assert from "node:assert/strict";
import { test } from "node:test";
import { anchorId, assessmentTimeline, dayDifference, gradePaper, passedGates, remaining, rubricKeys, speakingTarget } from "../assessment";
import { anchorPaper, legacyPapers, modernPapers, tocflPaper } from "../content/assessment";
import type { SessionResult } from "../progress-model";

test("each supported paper can be graded and unanswered items are incorrect", () => {
  for (const paper of [anchorPaper, ...legacyPapers, ...modernPapers, tocflPaper]) {
    assert.ok(paper.questions.length > 0);
    assert.equal(new Set(paper.questions.map(item => item.id)).size, paper.questions.length);
    assert.ok(paper.questions.every(item => item.part !== "listening" || item.text.length > 0));
    const answers = Object.fromEntries(paper.questions.map(item => [item.id, item.correct]));
    assert.equal(gradePaper(paper.questions, answers).correct, paper.questions.length);
    delete answers[paper.questions[0].id];
    assert.equal(gradePaper(paper.questions, answers).wrong.length, 1);
  }
  assert.equal(legacyPapers[0].questions.length, 40);
});

test("deadline survives a suspended tab and milestone dates use Vietnam calendar days", () => {
  assert.equal(remaining(2050, 40), 3);
  assert.equal(remaining(2050, 9000), 0);
  assert.equal(dayDifference(Date.parse("2026-11-26T16:59:00Z"), Date.parse("2026-11-26T17:01:00Z")), 1);
  assert.equal(speakingTarget(100, 2), 110);
  assert.equal(speakingTarget(null, 2), 90);
  assert.deepEqual(rubricKeys("speaking"), ["vocabulary", "grammar", "coherence"]);
});

test("only signed-in study results tagged for the matching assessment establish eligibility", () => {
  const row: SessionResult = { id: "test", at: 100, type: "test", score: 8, total: 10, xpEarned: 0, examKind: "unit", examId: "gate-hsk1-v1" };
  assert.equal(passedGates([row, { ...row, examId: "gate-hsk2-v1", score: 7 }]).length, 1);
  assert.equal(passedGates([{ ...row, examKind: "hsk-mock" }]).length, 0);
  const baseline = { ...row, examId: anchorId(0), examKind: "periodic" as const };
  assert.equal(assessmentTimeline([{ ...baseline, at: 200 }, baseline, { ...row, examId: anchorId(30) }]).baseline?.at, 100);
  assert.equal(assessmentTimeline([baseline, { ...row, examId: anchorId(30) }]).rows[1].attempt, undefined);
});
