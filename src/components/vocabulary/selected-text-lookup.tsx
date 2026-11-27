"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ResourceMenu } from "@/components/resources/resource-tools";

export function SelectedTextLookup() {
  const [selected, setSelected] = useState("");
  useEffect(() => {
    function update() {
      const selection = window.getSelection();
      const text = selection?.toString().trim() ?? "";
      if (selection?.anchorNode && document.getElementById("app-study-content")?.contains(selection.anchorNode) &&
        text.length <= 40 && /\p{Script=Han}/u.test(text)) setSelected(text);
      else setSelected("");
    }
    document.addEventListener("selectionchange", update);
    return () => document.removeEventListener("selectionchange", update);
  }, []);
  return selected && <div className="fixed bottom-5 right-5 z-40 max-w-[80vw] space-y-2 rounded-lg border bg-card p-3 shadow-lg"
    onMouseDown={event => event.preventDefault()}>
    <Link href={`/dictionary?q=${encodeURIComponent(selected)}`}
      onClick={() => { window.getSelection()?.removeAllRanges(); setSelected(""); }} className="text-sm underline">
      Tra “{selected}”
    </Link>
    <ResourceMenu key={selected} word={selected} />
  </div>;
}
