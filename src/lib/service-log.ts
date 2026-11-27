type ServiceLog = "push-dispatch" | "server-error";

export async function writeServiceLog(event: ServiceLog, details: { sent?: number; failed?: number; scope?: string } = {}) {
  const host = process.env.LOGTAIL_INGEST_HOST;
  const token = process.env.LOGTAIL_SOURCE_TOKEN;
  if (!host || !token || !/^[a-z0-9.-]+\.betterstackdata\.com$/i.test(host)) return;
  try {
    await fetch(`https://${host}`, {
      method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ message: event, service: "chinese-compass", ...details }),
      redirect: "error", signal: AbortSignal.timeout(2000),
    });
  } catch { /* Logging remains optional. */ }
}
