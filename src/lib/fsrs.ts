import { FSRS, Rating, Grade, FSRSParameters, generatorParameters, createEmptyCard, Card, State } from "ts-fsrs";

const DEFAULT_PARAMETERS: Partial<FSRSParameters> = {
  request_retention: 0.9,
  maximum_interval: 36500,
  enable_fuzz: true,
  w: [
    0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575,
    0.1192, 1.01925, 1.9395, 0.11, 0.29605, 2.2698, 0.2315, 2.9898, 0.51655,
    0.6621,
  ],
};

export const fsrs = new FSRS(DEFAULT_PARAMETERS);

export function ratingToNumber(rating: "again" | "hard" | "good" | "easy"): Grade {
  switch (rating) {
    case "again":
      return Rating.Again as Grade;
    case "hard":
      return Rating.Hard as Grade;
    case "good":
      return Rating.Good as Grade;
    case "easy":
      return Rating.Easy as Grade;
  }
}

export function numberToRating(n: number): "again" | "hard" | "good" | "easy" {
  switch (n) {
    case 1:
      return "again";
    case 2:
      return "hard";
    case 3:
      return "good";
    case 4:
      return "easy";
    default:
      return "good";
  }
}

export function stateToString(state: State): "new" | "learning" | "review" | "relearning" {
  switch (state) {
    case State.New:
      return "new";
    case State.Learning:
      return "learning";
    case State.Review:
      return "review";
    case State.Relearning:
      return "relearning";
  }
}

export function stringToState(state: "new" | "learning" | "review" | "relearning"): State {
  switch (state) {
    case "new":
      return State.New;
    case "learning":
      return State.Learning;
    case "review":
      return State.Review;
    case "relearning":
      return State.Relearning;
  }
}

export interface FSRSState {
  due: Date;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  reps: number;
  lapses: number;
  state: "new" | "learning" | "review" | "relearning";
  lastReview?: Date;
}

export function cardToFSRSState(card: Card): FSRSState {
  return {
    due: card.due,
    stability: card.stability,
    difficulty: card.difficulty,
    elapsedDays: card.elapsed_days,
    scheduledDays: card.scheduled_days,
    reps: card.reps,
    lapses: card.lapses,
    state: stateToString(card.state),
    lastReview: card.last_review,
  };
}

export function createFSRSCard(initialState?: Partial<FSRSState>): Card {
  const card = createEmptyCard();
  if (initialState) {
    if (initialState.due) card.due = initialState.due;
    if (initialState.stability) card.stability = initialState.stability;
    if (initialState.difficulty) card.difficulty = initialState.difficulty;
    if (initialState.elapsedDays) card.elapsed_days = initialState.elapsedDays;
    if (initialState.scheduledDays) card.scheduled_days = initialState.scheduledDays;
    if (initialState.reps) card.reps = initialState.reps;
    if (initialState.lapses) card.lapses = initialState.lapses;
    if (initialState.state) card.state = stringToState(initialState.state);
    if (initialState.lastReview) card.last_review = initialState.lastReview;
  }
  return card;
}

export function reviewCard(
  card: Card,
  rating: "again" | "hard" | "good" | "easy",
  now: Date = new Date()
): { card: Card; log: unknown } {
  const result = fsrs.next(card, now, ratingToNumber(rating));
  return { card: result.card, log: result.log };
}

export function getNextIntervals(card: Card, now: Date = new Date()): Record<"again" | "hard" | "good" | "easy", number> {
  const ratings: Array<"again" | "hard" | "good" | "easy"> = ["again", "hard", "good", "easy"];
  const intervals: Record<"again" | "hard" | "good" | "easy", number> = {
    again: 0,
    hard: 0,
    good: 0,
    easy: 0,
  };
  for (const r of ratings) {
    const result = fsrs.next(card, now, ratingToNumber(r));
    intervals[r] = result.card.scheduled_days;
  }
  return intervals;
}

export function sm2ToFSRS(
  easeFactor: number,
  interval: number,
  repetitions: number,
  dueAt: Date | string | number,
  lastReviewed: Date | string | number
): Card {
  const card = createEmptyCard();
  const due = dueAt instanceof Date ? dueAt : new Date(dueAt);
  const last = lastReviewed instanceof Date ? lastReviewed : new Date(lastReviewed);
  
  card.due = due;
  card.last_review = last;
  card.reps = repetitions;
  card.elapsed_days = Math.max(0, Math.floor((due.getTime() - last.getTime()) / (1000 * 60 * 60 * 24)));
  card.scheduled_days = interval;
  
  const stability = interval > 0 ? interval : 0.1;
  card.stability = stability;
  
  const difficulty = Math.max(1, Math.min(10, 10 - easeFactor * 2));
  card.difficulty = difficulty;
  
  if (repetitions === 0) {
    card.state = State.New;
  } else if (card.elapsed_days < card.scheduled_days) {
    card.state = State.Learning;
  } else {
    card.state = State.Review;
  }
  
  return card;
}

export function getDefaultFSRSCard(): Card {
  return createEmptyCard();
}