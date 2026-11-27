"use client";

import { useEffect } from "react";

let modulePromise: Promise<typeof import("@sentry/browser")> | undefined;
let lastSent = 0;

export function reportClientError(kind: "window-error" | "unhandled-rejection" | "react-boundary") {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
  if (!dsn || Date.now() - lastSent < 30_000) return;
  lastSent = Date.now();
  modulePromise ??= import("@sentry/browser").then(sentry => {
    sentry.init({
      dsn, defaultIntegrations: false,
      beforeSend(event) {
        return {
          type: event.type, event_id: event.event_id, timestamp: event.timestamp, platform: "javascript",
          message: event.message, level: "error", tags: { service: "chinese-compass" } };
      },
    });
    return sentry;
  });
  void modulePromise.then(sentry => sentry.captureMessage(`Chinese Compass: ${kind}`, "error")).catch(() => {
    modulePromise = undefined;
  });
}

export function ClientObservability() {
  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SENTRY_DSN) return;
    const error = () => reportClientError("window-error");
    const rejection = () => reportClientError("unhandled-rejection");
    window.addEventListener("error", error);
    window.addEventListener("unhandledrejection", rejection);
    return () => {
      window.removeEventListener("error", error);
      window.removeEventListener("unhandledrejection", rejection);
    };
  }, []);
  return null;
}
