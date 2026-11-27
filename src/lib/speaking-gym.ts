"use client";

/* ------------------------------------------------------------------ */
/*  P4 · Speaking Gym — logic thuần (không phụ thuộc ts-fsrs, unit test được) */
/* ------------------------------------------------------------------ */

export type ReflexGrade = "easy" | "good" | "hard" | "again";

/** Phân loại độ tránh bắt đầu nói (onset latency) theo §6.2 Reflex. */
export function latencyBucket(ms: number): ReflexGrade {
  if (ms < 2000) return "easy";
  if (ms < 4000) return "good";
  if (ms < 6000) return "hard";
  return "again";
}

/** Gợi ý nhãn hiển thị cho mỗi độ trễ. */
export function latencyLabel(grade: ReflexGrade): string {
  switch (grade) {
    case "easy": return "Dễ (phản xạ nhanh)";
    case "good": return "Tốt";
    case "hard": return "Khó";
    case "again": return "Lại (chưa nhớ)";
  }
}

/**
 * Ghép độ trễ với tự chấm của học viên -> đánh giá FSRS.
 * Quy tắc §6.2: <2s Easy · 2–4s Good · 4–6s Hard · >6s/lifeline Again.
 * Nếu dùng pheo cứu sinh -> ép về Again bất kể thời gian.
 */
export function gradeReflex(
  latencyMs: number,
  selfGrade: ReflexGrade,
  usedLifeline: boolean,
): ReflexGrade {
  if (usedLifeline) return "again";
  const byLatency = latencyBucket(latencyMs);
  const rank: Record<ReflexGrade, number> = { easy: 4, good: 3, hard: 2, again: 1 };
  return rank[selfGrade] <= rank[byLatency] ? selfGrade : byLatency;
}

/** Chuyển đổi đánh giá thành số điểm XP cho Reflex (theo §6.11). */
export function xpForReflexGrade(grade: ReflexGrade): number {
  switch (grade) {
    case "easy": return 5;
    case "good": return 3;
    case "hard": return 1;
    case "again": return 0;
  }
}

/* ------------------------------------------------------------------ */
/*  Bộ hẹn giờ bài 4/3/2 (Picture Talk)                               */
/* ------------------------------------------------------------------ */

export type Drill432Phase = "four" | "three" | "two" | "done";

export const DRILL_432_SECONDS: Record<Drill432Phase, number> = {
  four: 240,
  three: 180,
  two: 120,
  done: 0,
};

export function nextDrill432Phase(phase: Drill432Phase): Drill432Phase {
  switch (phase) {
    case "four": return "three";
    case "three": return "two";
    case "two": return "done";
    default: return "done";
  }
}
