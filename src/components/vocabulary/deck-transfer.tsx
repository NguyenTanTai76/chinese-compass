"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { parseAnkiText, exportAnkiText } from "@/lib/anki-text";
import { useAuth } from "@/lib/auth/context";
import { saveCards } from "@/lib/progress";
import type { VocabEntry } from "@/lib/content/vocab";

export function DeckTransfer({ cards }: { cards: VocabEntry[] }) {
  const { user } = useAuth();
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState("");

  async function importFile(file: File) {
    setPending(true);
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error("Vui lòng chọn tệp văn bản tối đa 5 MB.");
      const imported = parseAnkiText(new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer()));
      const { saved, duplicates, failed } = saveCards(user?.id, imported.cards);
      setStatus(imported.cards.length || imported.skipped
        ? `Đã nhập ${saved} thẻ · ${duplicates} đã lưu · ${imported.skipped} dòng bỏ qua · ${failed} lỗi lưu.`
        : "Tệp chưa có thẻ để nhập.");
    } catch (error) {
      setStatus(error instanceof TypeError ? "Hãy xuất tệp văn bản UTF-8 từ Anki." :
        error instanceof Error ? error.message : "Không đọc được tệp.");
    } finally {
      setPending(false);
    }
  }

  function download(format: "anki" | "csv") {
    const url = URL.createObjectURL(new Blob([exportAnkiText(cards, format)], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = format === "anki" ? "chinese-compass-anki.txt" : "chinese-compass.csv";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <details className="rounded-xl border bg-card p-4">
    <summary className="cursor-pointer font-medium">Nhập / xuất thẻ Anki và CSV</summary>
    <p className="my-3 text-sm text-muted-foreground">Trong Anki, chọn xuất ghi chú dạng văn bản UTF-8. Xếp cột theo thứ tự Hán tự, nghĩa, pinyin, HSK. Hai cột cuối có thể để trống.</p>
    <input ref={input} type="file" hidden accept=".txt,.tsv,.csv" onChange={event => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (file) void importFile(file);
    }} />
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant="outline" disabled={pending} onClick={() => input.current?.click()}>Nhập thẻ</Button>
      <Button size="sm" variant="outline" disabled={!cards.length} onClick={() => download("anki")}>Xuất Anki TXT</Button>
      <Button size="sm" variant="outline" disabled={!cards.length} onClick={() => download("csv")}>Xuất CSV</Button>
    </div>
    {status && <p role="status" className="mt-2 text-sm">{status}</p>}
  </details>;
}
