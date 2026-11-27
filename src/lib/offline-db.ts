import { Dexie } from "dexie";
import type { VocabEntry } from "@/lib/content/vocab";
import type { Phrase } from "@/lib/content/phrases";

export interface OfflineVocabCard {
  id: string;
  hanzi: string;
  pinyin: string;
  meaningVi: string;
  hskLevel: number;
  audioUrl?: string;
  easeFactor: number;
  interval: number;
  repetitions: number;
  dueAt: number;
  lastReviewed: number;
  createdAt: number;
  synced: boolean;
  dirty: boolean;
  fsrs?: {
    due: string;
    stability: number;
    difficulty: number;
    elapsedDays: number;
    scheduledDays: number;
    reps: number;
    lapses: number;
    state: "new" | "learning" | "review" | "relearning";
    lastReview: string | null;
  };
}

export interface OfflinePhraseCard {
  id: string;
  phraseId: string;
  correct: boolean;
  score: number;
  createdAt: number;
  synced: boolean;
  dirty: boolean;
}

export interface OfflineProgressEvent {
  id: string;
  userId: string;
  sequence: number;
  event: unknown;
  createdAt: number;
  synced: boolean;
}

export interface OfflineStudyLog {
  id: string;
  userId: string;
  type: string;
  count: number;
  xpEarned: number;
  date: string;
  createdAt: number;
  synced: boolean;
  dirty: boolean;
}

export interface OfflineSettings {
  key: string;
  value: string;
  updatedAt: number;
  synced: boolean;
}

export class ChineseCompassDB extends Dexie {
  vocabCards!: Dexie.Table<OfflineVocabCard, string>;
  phraseCards!: Dexie.Table<OfflinePhraseCard, string>;
  progressEvents!: Dexie.Table<OfflineProgressEvent, string>;
  studyLogs!: Dexie.Table<OfflineStudyLog, string>;
  settings!: Dexie.Table<OfflineSettings, string>;
  vocabCache!: Dexie.Table<VocabEntry & { cachedAt: number }, string>;
  phraseCache!: Dexie.Table<Phrase & { cachedAt: number }, string>;
  voiceDiaryAudio!: Dexie.Table<{ userId: string; id: string; audio: Blob }, [string, string]>;

  constructor() {
    super("ChineseCompassDB");
    this.version(1).stores({
      vocabCards: "id, hanzi, hskLevel, dueAt, synced, dirty",
      phraseCards: "id, phraseId, synced, dirty",
      progressEvents: "id, userId, sequence, synced",
      studyLogs: "id, userId, date, type, synced, dirty",
      settings: "key, synced",
      vocabCache: "hanzi, hskLevel, cachedAt",
      phraseCache: "chinese, cachedAt",
    });
    this.version(2).stores({ voiceDiaryAudio: "[userId+id], userId" });
  }
}

export const db = new ChineseCompassDB();

export async function initOfflineDB() {
  await db.open();
  return db;
}

export async function cacheVocab(vocab: VocabEntry[]) {
  const now = Date.now();
  const items = vocab.map((v) => ({ ...v, cachedAt: now }));
  await db.vocabCache.bulkPut(items);
}

export async function cachePhrases(phrases: Phrase[]) {
  const now = Date.now();
  const items = phrases.map((p) => ({ ...p, cachedAt: now }));
  await db.phraseCache.bulkPut(items);
}

export async function getCachedVocab(hskLevel?: number): Promise<VocabEntry[]> {
  let query = db.vocabCache.toCollection();
  if (hskLevel) query = query.filter((v) => v.hskLevel === hskLevel);
  return query.toArray();
}

export async function getCachedPhrases(): Promise<Phrase[]> {
  return db.phraseCache.toArray();
}
