"use client";

import {
  createEmptyCard,
  type Card,
} from "ts-fsrs";
import { reviewCard, createFSRSCard } from "./fsrs";
import type { ReflexGrade } from "./speaking-gym";

/* ------------------------------------------------------------------ */
/*  P4 · Speaking Gym — persistence FSRS cho thẻ Reflex (localStorage) */
/* ------------------------------------------------------------------ */

const REFLEX_CARD_PREFIX = "cc_reflex_card_v1:";

export function getReflexCardKey(promptId: string): string {
  return `${REFLEX_CARD_PREFIX}${promptId}`;
}

export function loadReflexCard(promptId: string): Card | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(getReflexCardKey(promptId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Card> & { state?: string };
    const card = createEmptyCard();
    Object.assign(card, parsed);
    if (parsed.state) card.state = parsed.state as Card["state"];
    if (parsed.due) card.due = new Date(parsed.due);
    if (parsed.last_review) card.last_review = new Date(parsed.last_review);
    return card;
  } catch {
    return null;
  }
}

export function saveReflexCard(promptId: string, card: Card): void {
  if (typeof window === "undefined") return;
  try {
    const serial: Record<string, unknown> = {
      due: card.due.toISOString(),
      stability: card.stability,
      difficulty: card.difficulty,
      elapsed_days: card.elapsed_days,
      scheduled_days: card.scheduled_days,
      reps: card.reps,
      lapses: card.lapses,
      state: card.state,
      last_review: card.last_review?.toISOString() ?? null,
    };
    window.localStorage.setItem(getReflexCardKey(promptId), JSON.stringify(serial));
  } catch {
    // ignore quota errors
  }
}

/** Áp dụng đánh giá Reflex vào thẻ FSRS và lưu. Trả về thẻ đã cập nhật. */
export function reviewReflexCard(
  promptId: string,
  grade: ReflexGrade,
  now: Date = new Date(),
): { card: Card; intervalDays: number } {
  const existing = loadReflexCard(promptId);
  const card = existing ?? createFSRSCard();
  const { card: updated } = reviewCard(card, grade, now);
  saveReflexCard(promptId, updated);
  return { card: updated, intervalDays: updated.scheduled_days };
}

/** Danh sách prompt cần ôn hôm nay (due <= now); thẻ mới luôn trong danh sách. */
export function getDueReflexPrompts(
  prompts: { id: string }[],
  now: Date = new Date(),
): string[] {
  const due: string[] = [];
  for (const p of prompts) {
    const card = loadReflexCard(p.id);
    if (!card) {
      due.push(p.id);
      continue;
    }
    if (card.due.getTime() <= now.getTime()) due.push(p.id);
  }
  return due;
}
