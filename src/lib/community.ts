import { learningDay } from "./progress-model";

const dayMs = 86_400_000;
const vietnam = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });

export function studyWeek(at: number) {
  const learningDate = learningDay(at);
  const date = new Date(`${learningDate}T03:00:00+07:00`);
  const weekday = (new Date(`${learningDate}T00:00:00Z`).getUTCDay() + 6) % 7;
  const start = date.getTime() - weekday * dayMs;
  return { start, end: start + 7 * dayMs, id: vietnam.format(start) };
}

export function weeklyStats(results: { at: number; type: string }[], at: number) {
  const week = studyWeek(at);
  const rows = results.filter(row => row.at >= week.start && row.at < week.end && row.at <= at);
  return {
    ...week,
    days: new Set(rows.map(row => learningDay(row.at))).size,
    sessions: rows.length,
    speaking: rows.filter(row => row.type === "speaking" || row.type === "reflex" || row.type === "shadowing").length,
  };
}

export function nextReminder(time: string, at: number) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  const next = Date.parse(`${vietnam.format(at)}T${time}:00+07:00`);
  return new Date(next > at ? next : next + dayMs).toISOString();
}

export function pushEndpoint(value: unknown) {
  if (typeof value !== "string" || value.length > 2048) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port || url.hash || url.pathname === "/") return null;
    const host = url.hostname;
    if (host === "fcm.googleapis.com" || host === "updates.push.services.mozilla.com" ||
        host.endsWith(".notify.windows.com") || host.endsWith(".push.apple.com")) return url.href;
  } catch { /* Reject malformed input. */ }
  return null;
}
