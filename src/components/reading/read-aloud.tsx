"use client";

import { pinyin } from "pinyin-pro";
import { Button } from "@/components/ui/button";
import { useSpeechMetrics } from "@/lib/pronunciation/useSpeechMetrics";

export function ReadAloud({ sentence, onStart }: { sentence: string; onStart: () => void }) {
  const hanzi = sentence.match(/\p{Script=Han}/gu)?.join("") ?? "";
  const { state, startRecording, stopRecording, isSupported, result, error } = useSpeechMetrics({
    targetPinyin: pinyin(hanzi),
    silenceDuration: 1600,
  });
  const duration = result?.metrics.speechDuration ?? 0;
  return <div className="space-y-2">
    <p lang="zh" className="hanzi text-xl">{sentence}</p>
    <Button size="sm" variant="outline" disabled={!isSupported || state === "processing" || !hanzi}
      onClick={() => {
        if (state === "listening") stopRecording();
        else { onStart(); void startRecording(); }
      }}>
      {state === "processing" ? "Đang phân tích" : state === "listening" ? "Kết thúc ghi âm" : "Đọc to câu này"}
    </Button>
    {!isSupported && <p className="text-sm text-muted-foreground">Tính năng đọc to cần trình duyệt hỗ trợ micro.</p>}
    {result && <p className="text-sm" role="status">
      Thanh điệu ước tính {result.overallScore}/100
      {duration > 0 && ` · ${Math.round(hanzi.length / duration * 60)} chữ/phút nếu đã đọc trọn câu`}
    </p>}
    {error && <p className="text-sm" role="status">{error}</p>}
  </div>;
}
