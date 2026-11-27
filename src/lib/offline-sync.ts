import { db } from "./offline-db";
import type { OfflineVocabCard, OfflinePhraseCard, OfflineProgressEvent, OfflineStudyLog } from "./offline-db";

const SYNC_INTERVAL = 30000;

let syncTimer: ReturnType<typeof setInterval> | null = null;
let isSyncing = false;

function getAuthHeaders(): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("sb-access-token") : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
      ...options.headers,
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Request failed" }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

async function pushVocabCards() {
  const dirtyCards = await db.vocabCards.filter(card => card.dirty).toArray();
  for (const card of dirtyCards) {
    try {
      const { dirty, synced, ...payload } = card;
      await apiRequest("/api/vocab/reviews/sync", {
        method: "POST",
        body: JSON.stringify({ reviews: [payload] }),
      });
      await db.vocabCards.update(card.id, { synced: true, dirty: false });
    } catch (err) {
      console.warn("Failed to sync vocab card:", card.id, err);
    }
  }
}

async function pushPhraseCards() {
  const dirtyCards = await db.phraseCards.filter(card => card.dirty).toArray();
  for (const card of dirtyCards) {
    try {
      const { dirty, synced, ...payload } = card;
      await apiRequest("/api/phrase/reviews/sync", {
        method: "POST",
        body: JSON.stringify({ reviews: [payload] }),
      });
      await db.phraseCards.update(card.id, { synced: true, dirty: false });
    } catch (err) {
      console.warn("Failed to sync phrase card:", card.id, err);
    }
  }
}

async function pushProgressEvents() {
  const unsynced = await db.progressEvents.filter(event => !event.synced).toArray();
  for (const event of unsynced) {
    try {
      await apiRequest("/api/progress/sync", {
        method: "POST",
        body: JSON.stringify({ owner: event.userId, events: [event.event] }),
      });
      await db.progressEvents.update(event.id, { synced: true });
    } catch (err) {
      console.warn("Failed to sync progress event:", event.id, err);
    }
  }
}

async function pushStudyLogs() {
  const dirtyLogs = await db.studyLogs.filter(log => log.dirty).toArray();
  for (const log of dirtyLogs) {
    try {
      const { dirty, synced, ...payload } = log;
      await apiRequest("/api/progress", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      await db.studyLogs.update(log.id, { synced: true, dirty: false });
    } catch (err) {
      console.warn("Failed to sync study log:", log.id, err);
    }
  }
}

async function pullVocabCards() {
  try {
    const data = await apiRequest<{ reviews: OfflineVocabCard[] }>(`/api/vocab/reviews`);
    for (const card of data.reviews) {
      await db.vocabCards.put({ ...card, synced: true, dirty: false });
    }
  } catch (err) {
    console.warn("Failed to pull vocab cards:", err);
  }
}

async function pullPhraseCards() {
  try {
    const data = await apiRequest<{ reviews: OfflinePhraseCard[] }>(`/api/phrase/reviews`);
    for (const card of data.reviews) {
      await db.phraseCards.put({ ...card, synced: true, dirty: false });
    }
  } catch (err) {
    console.warn("Failed to pull phrase cards:", err);
  }
}

async function pullProgressEvents(userId: string) {
  try {
    const data = await apiRequest<{ events: OfflineProgressEvent[] }>(`/api/progress?owner=${userId}`);
    for (const event of data.events) {
      await db.progressEvents.put({ ...event, synced: true });
    }
  } catch (err) {
    console.warn("Failed to pull progress events:", err);
  }
}

export async function fullSync(userId: string) {
  if (isSyncing) return;
  isSyncing = true;

  try {
    await pushVocabCards();
    await pushPhraseCards();
    await pushProgressEvents();
    await pushStudyLogs();

    await pullVocabCards();
    await pullPhraseCards();
    await pullProgressEvents(userId);
  } finally {
    isSyncing = false;
  }
}

export function startBackgroundSync(getUserId: () => string | null) {
  if (syncTimer) return;

  syncTimer = setInterval(async () => {
    const userId = getUserId();
    if (userId && navigator.onLine) {
      await fullSync(userId);
    }
  }, SYNC_INTERVAL);

  window.addEventListener("online", async () => {
    const userId = getUserId();
    if (userId) await fullSync(userId);
  });
}

export function stopBackgroundSync() {
  if (syncTimer) {
    clearInterval(syncTimer);
    syncTimer = null;
  }
}

export async function saveVocabCardLocal(card: Omit<OfflineVocabCard, "synced" | "dirty">) {
  await db.vocabCards.put({ ...card, synced: false, dirty: true });
}

export async function savePhraseCardLocal(card: Omit<OfflinePhraseCard, "synced" | "dirty">) {
  await db.phraseCards.put({ ...card, synced: false, dirty: true });
}

export async function saveProgressEventLocal(event: Omit<OfflineProgressEvent, "synced">) {
  await db.progressEvents.put({ ...event, synced: false });
}

export async function saveStudyLogLocal(log: Omit<OfflineStudyLog, "synced" | "dirty">) {
  await db.studyLogs.put({ ...log, synced: false, dirty: true });
}

export async function getLocalVocabCards(): Promise<OfflineVocabCard[]> {
  return db.vocabCards.toArray();
}

export async function getLocalPhraseCards(): Promise<OfflinePhraseCard[]> {
  return db.phraseCards.toArray();
}

export async function getLocalProgressEvents(): Promise<OfflineProgressEvent[]> {
  return db.progressEvents.toArray();
}

export async function getLocalStudyLogs(): Promise<OfflineStudyLog[]> {
  return db.studyLogs.toArray();
}