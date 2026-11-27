import type { Question } from "./content/assessment";
import type { SessionResult } from "./progress-model";

export const milestones = [0, 30, 60, 90, 180, 365] as const;
export const anchorId = (day: number) => `p10-anchor-v1-day-${day}`;
const calendar = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });
export const percent = (score: number, total: number) => total > 0 ? Math.round(score * 100 / total) : 0;
export const remaining = (deadline: number, now: number) => Math.max(0, Math.ceil((deadline - now) / 1000));
export const examDeadline = (seconds: number) => Date.now() + seconds * 1000;

export function gradePaper(questions: Question[], answers: Record<string, number>) {
  const parts = { listening: { correct: 0, total: 0 }, reading: { correct: 0, total: 0 } };
  let correct = 0;
  const wrong: Question[] = [];
  for (const item of questions) {
    const section = parts[item.part];
    section.total++;
    if (answers[item.id] === item.correct) { section.correct++; correct++; }
    else wrong.push(item);
  }
  return { correct, total: questions.length, parts, wrong };
}

export function dayDifference(start: number, end: number) {
  return Math.floor((Date.parse(calendar.format(end)) - Date.parse(calendar.format(start))) / 86_400_000);
}

export function assessmentTimeline(results: SessionResult[]) {
  const first = (day: number) => results.filter(row => row.examKind === "periodic" && row.examId === anchorId(day))
    .sort((a, b) => a.at - b.at)[0];
  const baseline = first(0);
  return { baseline, rows: milestones.map(day => ({ day, attempt: day ? first(day) : baseline })) };
}

export function passedGates(results: SessionResult[]) {
  const earned = new Map<number, SessionResult>();
  for (const row of results) {
    const match = /^gate-hsk([1-9])-v1$/.exec(row.examId ?? "");
    if (!match || row.examKind !== "unit" || row.total <= 0 || row.score * 100 < row.total * 80) continue;
    const level = Number(match[1]);
    if (!earned.has(level) || earned.get(level)!.at > row.at) earned.set(level, row);
  }
  return [...earned.entries()].sort(([a], [b]) => a - b);
}

export function speakingTarget(baseline: number | null, level: number) {
  const reference = [50, 90, 110, 130, 150, 170, 180][Math.min(7, Math.max(1, level)) - 1];
  return baseline && baseline > 0 ? Math.round(baseline * 1.1) : reference;
}

export const rubricNames = {
  pronunciation: "Phát âm và thanh điệu",
  vocabulary: "Từ vựng",
  grammar: "Ngữ pháp",
  fluency: "Trôi chảy",
  coherence: "Mạch lạc và đáp ứng đề",
} as const;
export type RubricKey = keyof typeof rubricNames;
export type Feedback = { items: { key: RubricKey; score: number | null; comment: string }[]; practice: string };

export function rubricKeys(mode: "writing" | "speaking"): RubricKey[] {
  return mode === "speaking" ? ["vocabulary", "grammar", "coherence"] : ["vocabulary", "grammar", "fluency", "coherence"];
}
