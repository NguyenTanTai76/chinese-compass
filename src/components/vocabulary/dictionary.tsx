"use client";

import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { HandwritingLookup } from "@/components/vocabulary/handwriting-lookup";
import { ResourceMenu } from "@/components/resources/resource-tools";
import { saveCard, useStudyState } from "@/lib/progress";
import { speakChinese } from "@/lib/speech";
import { characterParts, falseFriends, loadP6Data, P6_DATA_CACHE, searchDictionary, type CharacterInfo } from "@/lib/vocab-dictionary";

export function Dictionary({ initialQuery = "", draw = false }: { initialQuery?: string; draw?: boolean }) {
  const [query, setQuery] = useState(initialQuery);
  const term = useDeferredValue(query);
  const [drawing, setDrawing] = useState(draw);
  const [cedict, setCedict] = useState("");
  const [readings, setReadings] = useState<Record<string, string>>({});
  const [characters, setCharacters] = useState<CharacterInfo>({});
  const [status, setStatus] = useState("");
  const [offline, setOffline] = useState("");
  const [preparing, setPreparing] = useState(false);
  const { state } = useStudyState();
  const results = useMemo(() => searchDictionary(term, cedict, readings, state.cards), [term, cedict, readings, state.cards]);

  useEffect(() => {
    let live = true;
    void loadP6Data<string>("cedict.txt").then(data => { if (live) setCedict(data); })
      .catch(() => { if (live) setStatus("Đang dùng kho từ tiếng Việt có sẵn. Chưa tải được CC-CEDICT."); });
    void loadP6Data<Record<string, string>>("han-viet.json").then(data => { if (live) setReadings(data); }).catch(() => {});
    void loadP6Data<CharacterInfo>("character-info.json").then(data => { if (live) setCharacters(data); }).catch(() => {});
    return () => { live = false; };
  }, []);

  async function prepareOffline() {
    setPreparing(true);
    setOffline("Đang tải học liệu ngoại tuyến…");
    try {
      if (!("caches" in window)) throw new Error();
      const index = await loadP6Data<string[]>("stroke-index.json");
      const cache = await caches.open(P6_DATA_CACHE);
      const assets = ["cedict.txt", "han-viet.json", "character-info.json", "stroke-index.json", ...index.map(name => `${name}.json`)];
      for (let start = 0; start < assets.length; start += 8) {
        await cache.addAll(assets.slice(start, start + 8).map(asset => `/p6/${asset}.gz`));
      }
      const registration = await navigator.serviceWorker?.getRegistration();
      if (registration || (process.env.NODE_ENV === "production" && "serviceWorker" in navigator)) {
        if (!registration) await navigator.serviceWorker.register("/sw.js");
        await import("hanzi-writer");
        const shell = await caches.open("chinese-compass-p6-shell-v1");
        const resources = performance.getEntriesByType("resource").map(resource => new URL(resource.name));
        const pages = await Promise.all(["/dictionary", "/vocab", "/writing"].map(async path => {
          const response = await fetch(path);
          if (!response.ok || response.redirected) throw new Error();
          const html = new DOMParser().parseFromString(await response.clone().text(), "text/html");
          await shell.put(path, response);
          return [...html.querySelectorAll("script[src], link[href]")]
            .map(element => new URL(element.getAttribute("src") ?? element.getAttribute("href") ?? "", location.origin));
        }));
        const scripts = [...new Set([...resources, ...pages.flat()].filter(url => url.origin === location.origin &&
          url.pathname.startsWith("/_next/static/") && /\.(?:js|css|woff2?|ttf|otf)$/.test(url.pathname))
          .map(url => url.href))];
        await shell.addAll(scripts);
      }
      const [words, hanViet, info] = await Promise.all([
        loadP6Data<string>("cedict.txt"),
        loadP6Data<Record<string, string>>("han-viet.json"),
        loadP6Data<CharacterInfo>("character-info.json"),
      ]);
      setCedict(words);
      setReadings(hanViet);
      setCharacters(info);
      setStatus("");
      setOffline("Đã lưu gói từ điển và nét chữ trên thiết bị.");
    } catch {
      setOffline("Chưa tải đủ học liệu. Kết nối mạng rồi thử lại.");
    } finally {
      setPreparing(false);
    }
  }

  return <div className="space-y-4">
    <label className="grid gap-1 text-sm">Từ cần tra
      <input className="rounded-md border bg-background p-2" value={query}
        onChange={event => setQuery(event.target.value)} placeholder="Hán tự, pinyin, tiếng Việt hoặc Hán-Việt" />
    </label>
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant="outline" aria-expanded={drawing} onClick={() => setDrawing(!drawing)}>Vẽ tra chữ</Button>
      <Button size="sm" variant="outline" disabled={preparing} onClick={() => void prepareOffline()}>Tải gói ngoại tuyến · 19 MB</Button>
    </div>
    {offline && <p role="status" className="text-sm">{offline}</p>}
    {drawing && <HandwritingLookup onSelect={setQuery} />}
    {status && <p className="text-sm text-muted-foreground" role="status">{status}</p>}
    {term.trim() && !results.length && <p role="status">Không tìm thấy mục từ phù hợp.</p>}
    <ul className="space-y-3">
      {results.map(word => <li key={word.hanzi} className="space-y-2 rounded-xl border bg-card p-4">
        <p><span className="hanzi text-2xl font-semibold" lang="zh">{word.hanzi}</span>
          {word.traditional && word.traditional !== word.hanzi && <span lang="zh"> · {word.traditional}</span>}
          {" · "}{word.pinyin}</p>
        {word.meaningVi && <p>{word.meaningVi}</p>}
        {word.hanViet && <p className="text-sm">Âm Hán-Việt {word.hanViet}</p>}
        {falseFriends[word.hanzi] && <p className="text-sm text-muted-foreground">{falseFriends[word.hanzi]}</p>}
        {word.glossEn && <p lang="en" className="text-sm text-muted-foreground">{word.glossEn}</p>}
        {characters[word.hanzi] && <p className="flex flex-wrap gap-2 text-sm">
          <span>Bộ thủ</span>
          <button type="button" className="underline" lang="zh" onClick={() => setQuery(characters[word.hanzi][0])}>
            {characters[word.hanzi][0]}
          </button>
          {characterParts(characters[word.hanzi][1]).map(char => <button key={char} type="button"
            className="underline" lang="zh" onClick={() => setQuery(char)}>{char}</button>)}
        </p>}
        <div className="flex flex-wrap items-center gap-2">
          <ResourceMenu word={word.hanzi} />
          <Button size="sm" variant="outline" onClick={() => void speakChinese(word.hanzi, 0.85)}>Nghe</Button>
          <Button size="sm" variant="outline" disabled={state.cards.some(card => card.hanzi === word.hanzi)}
            onClick={() => {
              if (!saveCard({ hanzi: word.hanzi, pinyin: word.pinyin, meaningVi: word.meaningVi || word.glossEn || word.hanzi, hskLevel: word.hskLevel || 1 })) {
                setStatus("Chưa lưu được thẻ. Hãy thử lại.");
              }
            }}>Lưu vào thẻ</Button>
          {/^[\p{Script=Han}]$/u.test(word.hanzi) && <Link className="text-sm underline" href={`/writing?lesson=${encodeURIComponent(word.hanzi)}`}>Luyện viết</Link>}
        </div>
      </li>)}
    </ul>
    <p className="text-xs text-muted-foreground">Dữ liệu từ Chinese Compass, CC-CEDICT và Unihan. <a className="underline" href="/p6/sources.txt">Nguồn và giấy phép</a></p>
  </div>;
}
