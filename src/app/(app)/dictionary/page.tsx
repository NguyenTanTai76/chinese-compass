"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Dictionary } from "@/components/vocabulary/dictionary";

export default function DictionaryPage() {
  const params = useSearchParams();
  const query = params.get("q") ?? "";
  return <div className="mx-auto max-w-3xl space-y-4">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h1 className="text-2xl font-bold text-primary">Từ điển Trung–Việt</h1>
      <Link className="text-sm underline" href="/vocab">Flashcard từ vựng</Link>
    </header>
    <Dictionary key={params.toString()} initialQuery={query} draw={params.get("draw") === "1"} />
  </div>;
}
