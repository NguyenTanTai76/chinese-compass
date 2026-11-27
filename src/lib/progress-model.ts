export type Flashcard = {
  hanzi: string;
  pinyin: string;
  meaningVi: string;
  hskLevel: number;
  addedAt: number;
};

export const sessionTypes = ["reflex", "dictation", "grammar", "reading", "shadowing", "test", "speaking"] as const;
export const examKinds = ["placement", "unit", "periodic", "hsk-mock"] as const;
export type ExamKind = typeof examKinds[number];

export type SessionInput = {
  type: typeof sessionTypes[number];
  score: number;
  total: number;
  examId?: string;
  examKind?: ExamKind;
};

export type SessionResult = SessionInput & {
  id: string;
  at: number;
  xpEarned: number;
};

export const reviewGrades = ["again", "hard", "good", "easy"] as const;
export type ReviewGrade = typeof reviewGrades[number];

export interface FSRSReviewState {
  due: string;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  reps: number;
  lapses: number;
  state: "new" | "learning" | "review" | "relearning";
  lastReview: string | null;
}

export type StudyState = {
  xp: number;
  streak: number;
  lastStudyDate: string;
  todayXp: number;
  todayDate: string;
  cards: Flashcard[];
  results: SessionResult[];
  reviews: Record<string, FSRSReviewState>;
};

export type TimeRange = "7d" | "30d" | "90d" | "180d" | "365d" | "all";

export interface StreakInfo {
  current: number;
  longest: number;
  lastStudyDate: string;
  activeDays: string[];
}

export interface XPStats {
  total: number;
  byDay: Record<string, number>;
  bySkill: Record<string, number>;
  averagePerDay: number;
  sessionsCount: number;
}

export interface ProgressOverview {
  range: TimeRange;
  xpStats: XPStats;
  streakInfo: StreakInfo;
  cardsLearned: number;
  cardsReviewed: number;
  reviewsCount: number;
  averageAccuracy: number;
}

export type ProgressEvent = { id: string; at: number } & (
  | { kind: "xp"; xp: number }
  | { kind: "session"; result: SessionInput; xp: number }
  | { kind: "save"; card: Omit<Flashcard, "addedAt"> }
  | { kind: "remove"; hanzi: string }
  | { kind: "review"; hanzi: string; grade: ReviewGrade }
);

import { reviewCard, createFSRSCard, getDefaultFSRSCard, cardToFSRSState } from "@/lib/fsrs";

const studyDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });

export function learningDay(at: number | Date) {
  return studyDate.format(Number(at) - 3 * 3_600_000);
}
const day = 86_400_000;

function fsrsToReviewState(card: ReturnType<typeof cardToFSRSState>): FSRSReviewState {
  return {
    due: card.due.toISOString(),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsedDays: card.elapsedDays,
    scheduledDays: card.scheduledDays,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    lastReview: card.lastReview?.toISOString() ?? null,
  };
}

export function scheduleReview(previous: FSRSReviewState | undefined, grade: ReviewGrade, at: number): FSRSReviewState {
  const card = previous ? createFSRSCard({
    due: new Date(previous.due),
    stability: previous.stability,
    difficulty: previous.difficulty,
    elapsedDays: previous.elapsedDays,
    scheduledDays: previous.scheduledDays,
    reps: previous.reps,
    lapses: previous.lapses,
    state: previous.state,
    lastReview: previous.lastReview ? new Date(previous.lastReview) : undefined,
  }) : getDefaultFSRSCard();

  const { card: updatedCard } = reviewCard(card, grade, new Date(at));
  return fsrsToReviewState(cardToFSRSState(updatedCard));
}

export function buildStudyState(events: ProgressEvent[], now = Date.now()): StudyState {
  const todayDate = learningDay(now);
  const cards = new Map<string, Flashcard>();
  const results: SessionResult[] = [];
  const activeDays = new Set<string>();
  let xp = 0;
  let todayXp = 0;
  const reviews = new Map<string, FSRSReviewState>();
  const seen = new Set<string>();

  const ordered = [...events].sort((a, b) => a.at - b.at || a.id.localeCompare(b.id));
  for (const event of ordered) {
    if (seen.has(event.id)) continue;
    seen.add(event.id);
    if (event.kind === "save") {
      cards.set(event.card.hanzi, { ...event.card, addedAt: event.at });
    } else if (event.kind === "remove") {
      cards.delete(event.hanzi);
    } else if (event.kind === "review") {
      reviews.set(event.hanzi, scheduleReview(reviews.get(event.hanzi), event.grade, event.at));
      const date = learningDay(event.at);
      const reward = event.grade === "again" ? 1 : 2;
      xp += reward;
      if (date === todayDate) todayXp += reward;
      activeDays.add(date);
    } else {
      const date = learningDay(event.at);
      xp += event.xp;
      if (date === todayDate) todayXp += event.xp;
      if (event.kind === "session") {
        activeDays.add(date);
        results.push({ ...event.result, id: event.id, at: event.at, xpEarned: event.xp });
      }
    }
  }

  const lastStudyDate = [...activeDays].sort().at(-1) ?? "";
  let streak = 0;
  for (let date = Date.parse(lastStudyDate); Number.isFinite(date); date -= day) {
    if (!activeDays.has(new Date(date).toISOString().slice(0, 10))) break;
    streak++;
  }

  return {
    xp, todayXp, todayDate, streak, lastStudyDate,
    cards: [...cards.values()].sort((a, b) => b.addedAt - a.addedAt),
    results: results.reverse().slice(0, 60),
    reviews: Object.fromEntries(reviews),
  };
}

function getRangeStart(range: TimeRange, now = Date.now()): number {
  const days = range === "7d" ? 7 : range === "30d" ? 30 : range === "90d" ? 90 : range === "180d" ? 180 : range === "365d" ? 365 : 36500;
  return now - days * day;
}

function formatDateForKey(ts: number): string {
  return learningDay(ts);
}

export function calculateStreakInfo(events: ProgressEvent[], now = Date.now()): StreakInfo {
  const activeDays = new Set<string>();
  for (const event of events) {
    const date = formatDateForKey(event.at);
    if (event.kind === "session" || event.kind === "review" || (event.kind === "xp" && event.xp > 0)) {
      activeDays.add(date);
    }
  }
  
  const sortedDays = [...activeDays].sort();
  const lastStudyDate = sortedDays.at(-1) ?? "";
  
  let currentStreak = 0;
  let longestStreak = 0;
  let tempStreak = 0;
  let prevDate: number | null = null;
  
  for (const dateStr of sortedDays) {
    const date = Date.parse(dateStr);
    if (prevDate !== null) {
      const diffDays = Math.round((date - prevDate) / day);
      if (diffDays === 1) {
        tempStreak++;
      } else {
        longestStreak = Math.max(longestStreak, tempStreak);
        tempStreak = 1;
      }
    } else {
      tempStreak = 1;
    }
    prevDate = date;
  }
  longestStreak = Math.max(longestStreak, tempStreak);
  
  if (lastStudyDate) {
    const today = formatDateForKey(now);
    const last = Date.parse(lastStudyDate);
    const todayDate = Date.parse(today);
    const diffDays = Math.round((todayDate - last) / day);
    currentStreak = diffDays <= 1 ? tempStreak : 0;
  }
  
  return {
    current: currentStreak,
    longest: longestStreak,
    lastStudyDate,
    activeDays: sortedDays,
  };
}

export function calculateXPStats(events: ProgressEvent[], range: TimeRange, now = Date.now()): XPStats {
  const rangeStart = getRangeStart(range, now);
  const byDay: Record<string, number> = {};
  const bySkill: Record<string, number> = {};
  let total = 0;
  let sessionsCount = 0;
  
  for (const event of events) {
    if (event.at < rangeStart) continue;
    
    const date = formatDateForKey(event.at);
    let xpEarned = 0;
    
    if (event.kind === "xp") {
      xpEarned = event.xp;
    } else if (event.kind === "session") {
      xpEarned = event.xp;
      sessionsCount++;
      const skill = event.result.type;
      bySkill[skill] = (bySkill[skill] || 0) + event.xp;
    } else if (event.kind === "review") {
      xpEarned = event.grade === "again" ? 1 : 2;
      bySkill["review"] = (bySkill["review"] || 0) + xpEarned;
    }
    
    if (xpEarned > 0) {
      byDay[date] = (byDay[date] || 0) + xpEarned;
      total += xpEarned;
    }
  }
  
  const activeDaysCount = Object.keys(byDay).length;
  const averagePerDay = activeDaysCount > 0 ? Math.round(total / activeDaysCount) : 0;
  
  return { total, byDay, bySkill, averagePerDay, sessionsCount };
}

export function calculateProgressOverview(events: ProgressEvent[], range: TimeRange, now = Date.now()): ProgressOverview {
  const rangeStart = getRangeStart(range, now);
  const streakInfo = calculateStreakInfo(events, now);
  const xpStats = calculateXPStats(events, range, now);
  
  let cardsLearned = 0;
  let cardsReviewed = 0;
  let reviewsCount = 0;
  let totalScore = 0;
  let totalQuestions = 0;
  
  for (const event of events) {
    if (event.at < rangeStart) continue;
    
    if (event.kind === "save") {
      cardsLearned++;
    } else if (event.kind === "review") {
      cardsReviewed++;
      reviewsCount++;
    } else if (event.kind === "session") {
      totalScore += event.result.score;
      totalQuestions += event.result.total;
    }
  }
  
  const averageAccuracy = totalQuestions > 0 ? Math.round((totalScore / totalQuestions) * 100) : 0;
  
  return {
    range,
    xpStats,
    streakInfo,
    cardsLearned,
    cardsReviewed,
    reviewsCount,
    averageAccuracy,
  };
}

export function getProgressOverviewForRanges(events: ProgressEvent[], ranges: TimeRange[], now = Date.now()): ProgressOverview[] {
  return ranges.map(range => calculateProgressOverview(events, range, now));
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown, max: number, min = 1): value is string {
  return typeof value === "string" && value.length >= min && value.length <= max;
}

function integer(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
}

export function isProgressEvent(value: unknown): value is ProgressEvent {
  if (!record(value) || !text(value.id, 36) ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value.id) ||
      !integer(value.at, 0, Date.now() + 7 * day)) return false;

  switch (value.kind) {
    case "xp":
      return integer(value.xp, 0, 2_147_483_647);
    case "session": {
      const result = value.result;
      if (!integer(value.xp, 0, 100_000) || !record(result) ||
          !sessionTypes.some((type) => type === result.type) ||
          !integer(result.total, 1, 100_000) ||
          typeof result.score !== "number" || !Number.isFinite(result.score) || result.score < 0 ||
          result.score > (result.type === "shadowing" ? 100 : result.total)) return false;

      if (result.examId === undefined && result.examKind === undefined) return true;
      return result.type === "test" && text(result.examId, 200) &&
        examKinds.some((kind) => kind === result.examKind);
    }
    case "save": {
      const card = value.card;
      return record(card) && text(card.hanzi, 100) && text(card.pinyin, 500, 0) &&
        text(card.meaningVi, 2000, 0) && integer(card.hskLevel, 1, 9);
    }
    case "remove":
      return text(value.hanzi, 100);
    case "review":
      return text(value.hanzi, 100) && reviewGrades.some(grade => grade === value.grade);
    default:
      return false;
  }
}
