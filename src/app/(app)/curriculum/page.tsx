"use client";

import Link from "next/link";
import { useState } from "react";
import { pinyin } from "pinyin-pro";
import { Button } from "@/components/ui/button";
import { speakChinese } from "@/lib/speech";
import { VOCAB_MAP } from "@/lib/content/vocab";
import entries from "../../../../data/p9/catalog.json";

const pageSize = 40;
const reading = ["p9-hsk1-family", "p9-hsk2-school", "p9-hsk3-weekend"];

export default function CurriculumPage() {
  const [level, setLevel] = useState(1);
  const [query, setQuery] = useState("");
  const [missingOnly, setMissingOnly] = useState(false);
  const [page, setPage] = useState(0);
  const term = query.trim().normalize("NFKC").toLowerCase();
  const band = entries.filter(row => row.level === level);
  const matches = band.filter(row => (!missingOnly || !row.localGloss) && (!term ||
    [row.label, row.headword, row.headword && VOCAB_MAP[row.headword]?.meaningVi].some(value => value?.toLowerCase().includes(term))));
  const visible = matches.slice(page * pageSize, (page + 1) * pageSize);

  return <div className="mx-auto max-w-4xl space-y-4">
    <header>
      <h1 className="text-2xl font-bold text-primary">Danh sách chuẩn HSK 1–3</h1>
      <p className="text-sm text-muted-foreground">Bảng từ theo chuẩn năng lực GF0025‑2021. Mục chưa có nghĩa trong kho học liệu có thể tra trong từ điển.</p>
    </header>
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <label>Cấp HSK{" "}<select value={level} className="rounded border bg-card p-2"
        onChange={event => { setLevel(Number(event.target.value)); setPage(0); }}>
        {[1, 2, 3].map(value => <option key={value} value={value}>HSK {value}</option>)}
      </select></label>
      <label>Tìm mục từ{" "}<input className="rounded border bg-card p-2" value={query}
        onChange={event => { setQuery(event.target.value); setPage(0); }} /></label>
      <label><input type="checkbox" checked={missingOnly} onChange={event => { setMissingOnly(event.target.checked); setPage(0); }} /> Thiếu nghĩa trong kho</label>
      <Link className="underline" href={`/reading?lesson=${reading[level - 1]}`}>Đọc bài mẫu</Link>
    </div>
    <p role="status" className="text-sm text-muted-foreground">{matches.length}/{band.length} mục từ</p>
    <ul className="space-y-2">
      {visible.map(row => {
        const entry = row.headword ? VOCAB_MAP[row.headword] : undefined;
        return <li key={row.number} className="flex flex-wrap items-center gap-3 rounded border bg-card p-3">
          <div className="min-w-0 flex-1">
            <p><span className="hanzi text-xl" lang="zh">{row.label}</span>{" "}
              {row.headword && <span className="text-sm">{entry?.pinyin || pinyin(row.headword)}</span>}</p>
            {entry?.meaningVi && <p className="text-sm">{entry.meaningVi}</p>}
          </div>
          {row.headword && <><Button size="sm" variant="outline" onClick={() => void speakChinese(row.headword!)}>Nghe</Button>
            <Link className="text-sm underline" href={`/dictionary?q=${encodeURIComponent(row.headword)}`}>Tra từ</Link></>}
        </li>;
      })}
    </ul>
    <div className="flex gap-2">
      <Button size="sm" variant="outline" disabled={!page} onClick={() => setPage(page - 1)}>Trang trước</Button>
      <Button size="sm" variant="outline" disabled={(page + 1) * pageSize >= matches.length} onClick={() => setPage(page + 1)}>Trang sau</Button>
    </div>
  </div>;
}
