"use client";

import { useRef, useState, type PointerEvent } from "react";
import { Button } from "@/components/ui/button";
import { recognizeCharacter, type Point, type Stroke } from "@/lib/handwriting";
import { loadP6Data } from "@/lib/vocab-dictionary";

export function HandwritingLookup({ onSelect }: { onSelect: (char: string) => void }) {
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [preview, setPreview] = useState<Stroke>([]);
  const [results, setResults] = useState<string[]>([]);
  const [status, setStatus] = useState("");
  const active = useRef<{ id: number; points: Point[] } | null>(null);
  const revision = useRef(0);

  function point(event: PointerEvent<SVGSVGElement>): Point {
    const box = event.currentTarget.getBoundingClientRect();
    return [(event.clientX - box.left) * 200 / box.width, (event.clientY - box.top) * 200 / box.height];
  }

  function clearResults() {
    revision.current++;
    setResults([]);
    setStatus("");
  }

  async function recognize() {
    const version = ++revision.current;
    setResults([]);
    setStatus("Đang nhận dạng…");
    try {
      const models = await loadP6Data<Record<string, Stroke[]>>(`draw-${strokes.length}.json`);
      const matches = recognizeCharacter(strokes, models);
      if (version !== revision.current) return;
      setResults(matches);
      setStatus(matches.length ? "Chọn chữ khớp với nét bạn viết." : "Không tìm thấy chữ phù hợp.");
    } catch {
      if (version === revision.current) setStatus("Chưa có dữ liệu cho số nét này trên thiết bị.");
    }
  }

  return <div className="space-y-2">
    <p id="drawing-instructions" className="text-sm text-muted-foreground">Viết một chữ theo đúng thứ tự nét, sau đó bấm Nhận dạng.</p>
    <svg viewBox="0 0 200 200" role="img" aria-label="Bảng viết tay" aria-describedby="drawing-instructions"
      className="aspect-square w-full max-w-56 touch-none rounded-lg border bg-background"
      onPointerDown={event => {
        if (event.button !== 0 || active.current || strokes.length >= 36) return;
        clearResults();
        event.currentTarget.setPointerCapture(event.pointerId);
        active.current = { id: event.pointerId, points: [point(event)] };
        setPreview(active.current.points);
      }}
      onPointerMove={event => {
        if (active.current?.id !== event.pointerId || active.current.points.length >= 512) return;
        active.current.points.push(point(event));
        setPreview([...active.current.points]);
      }}
      onPointerUp={event => {
        if (active.current?.id !== event.pointerId) return;
        const completed = [...active.current.points, point(event)];
        active.current = null;
        setStrokes(previous => [...previous, completed]);
        setPreview([]);
      }}
      onLostPointerCapture={event => {
        if (active.current?.id !== event.pointerId) return;
        active.current = null;
        setPreview([]);
      }}>
      <path d="M100 0v200 M0 100h200" stroke="currentColor" opacity=".2" strokeDasharray="4 4" />
      {[...strokes, preview].filter(stroke => stroke.length).map((stroke, index) =>
        <polyline key={index} points={[...stroke, stroke[stroke.length - 1]].map(p => p.join(",")).join(" ")}
          fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />)}
    </svg>
    <div className="flex flex-wrap gap-2">
      <Button size="sm" disabled={!strokes.length || Boolean(preview.length)} onClick={() => void recognize()}>Nhận dạng · {strokes.length} nét</Button>
      <Button size="sm" variant="outline" disabled={!strokes.length} onClick={() => { setStrokes(strokes.slice(0, -1)); clearResults(); }}>Bỏ nét cuối</Button>
      <Button size="sm" variant="outline" disabled={!strokes.length} onClick={() => { setStrokes([]); clearResults(); }}>Xóa bảng</Button>
    </div>
    <p className="text-sm" role="status">{status}</p>
    <div className="flex flex-wrap gap-2">
      {results.map(char => <Button key={char} lang="zh" variant="outline" onClick={() => onSelect(char)}>{char}</Button>)}
    </div>
  </div>;
}
