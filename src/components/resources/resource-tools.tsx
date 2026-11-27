"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { buildResourceLinks, providerNames, videoEmbed, type Resource, type ResourceLink, type VideoProvider } from "@/lib/resources/model";

function subscribeOnline(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

export function useOnline() {
  return useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);
}

function useResources(target?: ResourceLink, enabled = true, level?: number) {
  const params = new URLSearchParams();
  if (target) {
    params.set("type", target.target_type);
    params.set("key", target.target_key);
  }
  if (level) params.set("level", String(level));
  const query = params.toString();
  const [result, setResult] = useState<{ query: string; rows: Resource[] }>();
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    void fetch(`/api/resources?${query}`, { signal: controller.signal, cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error();
        const { resources } = await response.json() as { resources: Resource[] };
        setResult({ query, rows: resources });
      }).catch(() => {
        if (!controller.signal.aborted) setResult({ query, rows: [] });
      });
    return () => controller.abort();
  }, [enabled, query]);
  return result?.query === query ? result.rows : undefined;
}

export function ResourceMenu({ word, label = "Nghe / Tra thêm" }: { word: string; label?: string }) {
  const [open, setOpen] = useState(false);
  const online = useOnline();
  const valid = buildResourceLinks(word).length > 0;
  const rows = useResources({ target_type: "word", target_key: word }, valid && online && open);
  if (!valid) return null;
  return <details className="text-left text-sm" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary className="cursor-pointer underline">{label}</summary>
    {open && <div className="mt-2 grid gap-2 rounded-md border bg-card p-3">
      {online ? rows ? rows.length ? rows.map(row => <a key={row.id} href={row.url}
        target="_blank" rel="noopener noreferrer" className="underline">{providerNames[row.provider]} · {row.attribution}</a>)
        : <span>Chưa có liên kết đã xác minh cho từ này.</span>
        : <span role="status">Đang tìm học liệu…</span> : <span>Liên kết ngoài cần kết nối mạng.</span>}
      <Link href={`/dictionary?q=${encodeURIComponent(word)}`} className="underline">Tra từ điển trong ứng dụng</Link>
    </div>}
  </details>;
}

const preferenceKey = "cc-video-provider";
const preferenceEvent = "cc-video-provider-change";
function subscribeVideo(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(preferenceEvent, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(preferenceEvent, callback);
  };
}
function preferredVideo(): VideoProvider {
  try { return localStorage.getItem(preferenceKey) === "bilibili" ? "bilibili" : "youtube"; }
  catch { return "youtube"; }
}

export function ReferenceVideos({ target, level }: { target?: ResourceLink; level?: number }) {
  const online = useOnline();
  const provider = useSyncExternalStore(subscribeVideo, preferredVideo, () => "youtube" as const);
  const [playing, setPlaying] = useState<string>();
  const data = useResources(target, online, level);
  const rows = (data ?? []).filter(row => row.type === "video" && row.provider === provider && (!level || row.level === level)).slice(0, 3);
  return <section className="space-y-3 rounded-xl border bg-card p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="font-semibold">Video tham khảo</h2>
      <label className="text-sm">Nguồn{" "}
        <select className="rounded-md border bg-background p-1" value={provider} onChange={event => {
          try {
            localStorage.setItem(preferenceKey, event.target.value);
            window.dispatchEvent(new Event(preferenceEvent));
          } catch { /* Storage may be disabled by the browser. */ }
          setPlaying(undefined);
        }}><option value="youtube">YouTube</option><option value="bilibili">Bilibili</option></select>
      </label>
    </div>
    {!online ? <p className="text-sm">Video hiện không khả dụng ngoại tuyến.</p>
      : !data ? <p className="text-sm" role="status">Đang tải danh mục…</p>
        : !rows.length ? <p className="text-sm">Chưa có video đã xác minh cho mục này trên {providerNames[provider]}.</p>
          : rows.map(row => {
            const embed = videoEmbed(row);
            return <article key={row.id} className="space-y-2 border-t pt-3 text-sm">
              <h3 className="font-medium">{row.title}</h3>
              <p className="text-muted-foreground">{row.attribution} · HSK {row.level ?? "—"}{row.duration_seconds && ` · ${Math.ceil(row.duration_seconds / 60)} phút`}</p>
              <div className="flex gap-3">
                {embed && <button className="underline" onClick={() => setPlaying(playing === row.id ? undefined : row.id)}>
                  {playing === row.id ? "Đóng video" : "Phát video"}
                </button>}
                <a className="underline" href={row.url} target="_blank" rel="noopener noreferrer">Mở trên {providerNames[row.provider]}</a>
              </div>
              {embed && playing === row.id && <iframe className="aspect-video w-full rounded-md border" title={row.title}
                src={embed} referrerPolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />}
            </article>;
          })}
  </section>;
}
