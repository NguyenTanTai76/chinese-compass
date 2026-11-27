"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ReadAloud } from "@/components/reading/read-aloud";
import { useAuth } from "@/lib/auth/context";
import { remaining, rubricKeys, rubricNames, speakingTarget, type Feedback } from "@/lib/assessment";
import type { OralTask } from "@/lib/content/assessment";

const selfCheck = {
  vocabulary: "Rà từ dùng sai nghĩa và độ phù hợp của từ với chủ đề.",
  grammar: "Rà trật tự từ, trợ từ và câu chưa hoàn chỉnh.",
  fluency: "Đọc lại để tìm câu gãy ý hoặc đoạn nối thiếu tự nhiên.",
  coherence: "Đối chiếu từng yêu cầu của đề và thứ tự triển khai ý.",
  pronunciation: "Nghe lại các âm và thanh điệu dễ nhầm.",
};

export function AssessmentResponse({ mode, taskId, prompt, recordedText, disabled = false }: {
  mode: "speaking" | "writing"; taskId: string; prompt: string; recordedText?: string; disabled?: boolean;
}) {
  const [draft, setDraft] = useState(recordedText ?? "");
  const [feedback, setFeedback] = useState<Feedback>();
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function requestFeedback() {
    setBusy(true);
    setFeedback(undefined);
    setStatus("");
    try {
      const response = await fetch("/api/assessment-feedback", {
        method: "POST", headers: { "content-type": "application/json" },
        signal: AbortSignal.timeout(60_000),
        body: JSON.stringify({ mode, taskId, text: draft }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setFeedback(data);
    } catch (error) {
      setStatus(error instanceof Error && error.name === "Error" ? error.message : "Góp ý đang không khả dụng. Hãy tự rà theo tiêu chí.");
    } finally { setBusy(false); }
  }
  return <section className="space-y-3 rounded-xl border bg-card p-4">
    <h3 className="font-semibold">{mode === "writing" ? "Phần viết" : "Nhận xét transcript"}</h3>
    <p>{prompt}</p>
    <label className="grid gap-1 text-sm">{mode === "writing" ? "Bài viết tiếng Trung" : "Transcript tiếng Trung"}
      <textarea lang="zh" rows={4} maxLength={3000} value={draft} disabled={disabled || busy}
        onChange={event => { setDraft(event.target.value); setFeedback(undefined); }} className="rounded-md border bg-background p-2" />
    </label>
    <Button size="sm" disabled={disabled || busy || !/\p{Script=Han}/u.test(draft)} onClick={() => void requestFeedback()}>
      {busy ? "Đang đánh giá…" : "Gửi văn bản để AI góp ý"}
    </Button>
    {status && <p role="status" className="text-sm">{status}</p>}
    {mode === "speaking" && <p className="text-sm text-muted-foreground">Transcript dùng để nhận xét từ vựng, ngữ pháp và mức độ đáp ứng đề. Đánh giá phát âm và độ trôi chảy cần nghe bản ghi.</p>}
    <ul className="space-y-2 text-sm">
      {rubricKeys(mode).map(key => {
        const item = feedback?.items.find(value => value.key === key);
        return <li key={key} className="rounded border p-2">
          <strong>{rubricNames[key]}</strong>{item ? <> · {item.score}/5<p>{item.comment}</p></> : <p>{selfCheck[key]}</p>}
        </li>;
      })}
    </ul>
    {feedback?.practice && <p className="text-sm">Bước ôn tiếp theo · {feedback.practice}</p>}
  </section>;
}

function readBaseline(key: string) {
  try {
    const value = Number(localStorage.getItem(key));
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch { return null; }
}

export function OralPractice({ task }: { task: OralTask }) {
  return task.readAloud ? <section className="space-y-3 rounded-xl border bg-card p-4">
    <h2 className="text-lg font-semibold">{task.label}</h2>
    <p lang="zh">{task.prompt}</p>
    <ReadAloud sentence={task.readAloud} onStart={() => {}} />
  </section> : <RecordedResponse task={task} />;
}

function RecordedResponse({ task }: { task: OralTask }) {
  const { user } = useAuth();
  const storageKey = `cc-p10-speaking-baseline:${user?.id ?? "guest"}`;
  const [baseline, setBaseline] = useState(() => readBaseline(storageKey));
  const [seconds, setSeconds] = useState(task.seconds);
  const [phase, setPhase] = useState<"idle" | "preparing" | "recording" | "finished">("idle");
  const [clip, setClip] = useState<{ blob: Blob; url: string; duration: number }>();
  const [transcript, setTranscript] = useState("");
  const [status, setStatus] = useState("");
  const [transcribing, setTranscribing] = useState(false);
  const recording = useRef<MediaRecorder | null>(null);
  const revision = useRef(0);
  const urlRef = useRef("");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => {
    revision.current++;
    clearInterval(timer.current);
    if (recording.current) {
      recording.current.onstop = recording.current.ondataavailable = null;
      if (recording.current.state !== "inactive") recording.current.stop();
      recording.current.stream.getTracks().forEach(track => track.stop());
    }
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
  }, []);

  async function start() {
    const token = ++revision.current;
    setPhase("preparing");
    setStatus("");
    setClip(undefined);
    setTranscript("");
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (token !== revision.current) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      const recorder = new MediaRecorder(stream);
      recording.current = recorder;
      const chunks: Blob[] = [];
      const started = Date.now();
      const deadline = started + task.seconds * 1000;
      recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      recorder.onstop = () => {
        clearInterval(timer.current);
        recorder.stream.getTracks().forEach(track => track.stop());
        if (token !== revision.current) return;
        const blob = new Blob(chunks, { type: recorder.mimeType || chunks[0]?.type || "audio/webm" });
        if (urlRef.current) URL.revokeObjectURL(urlRef.current);
        urlRef.current = blob.size ? URL.createObjectURL(blob) : "";
        if (blob.size) setClip({ blob, url: urlRef.current, duration: Math.max(1, Math.round(Math.min(task.seconds, (Date.now() - started) / 1000))) });
        else setStatus("Bản ghi trống. Hãy thử lại.");
        setPhase("finished");
      };
      recorder.start();
      setPhase("recording");
      setSeconds(task.seconds);
      timer.current = window.setInterval(() => {
        const time = remaining(deadline, Date.now());
        setSeconds(time);
        if (!time && recorder.state === "recording") recorder.stop();
      }, 200);
    } catch {
      stream?.getTracks().forEach(track => track.stop());
      if (token !== revision.current) return;
      setStatus("Chưa thu được âm thanh. Bạn có thể nhập transcript hoặc thử lại với micro.");
      setPhase("idle");
    }
  }

  async function transcribe() {
    if (!clip) return;
    const token = revision.current;
    setTranscribing(true);
    setStatus("");
    try {
      const form = new FormData();
      const suffix = clip.blob.type.includes("mp4") ? "m4a" : clip.blob.type.includes("ogg") ? "ogg" : "webm";
      form.set("audio", clip.blob, `oral.${suffix}`);
      const response = await fetch("/api/stt", { method: "POST", body: form, signal: AbortSignal.timeout(45_000) });
      const data = await response.json();
      if (!response.ok || typeof data.text !== "string" || !data.text.trim()) throw new Error("Chưa nhận dạng được lời nói. Có thể gõ transcript.");
      if (token === revision.current) setTranscript(data.text.trim());
    } catch {
      if (token === revision.current) setStatus("Chưa nhận dạng được lời nói. Có thể gõ transcript.");
    } finally {
      if (token === revision.current) setTranscribing(false);
    }
  }

  const chars = transcript.match(/\p{Script=Han}/gu)?.length ?? 0;
  const speed = clip && chars ? Math.round(chars / clip.duration * 60) : null;
  const rank = Number(task.id.match(/\d$/)?.[0] ?? 3);
  return <div className="space-y-4">
    <section className="space-y-3 rounded-xl border bg-card p-4">
      <h2 className="text-lg font-semibold">{task.label}</h2>
      <p lang="zh" className="hanzi text-2xl">{task.prompt}</p>
      <ul className="list-disc pl-5 text-sm">{task.cues.map(cue => <li key={cue}>{cue}</li>)}</ul>
      <p className="text-sm">Giới hạn {task.seconds} giây · Mục tiêu tham khảo {speakingTarget(baseline, rank)} chữ/phút</p>
      {baseline !== null && <p className="text-sm">Baseline cá nhân {baseline} chữ/phút</p>}
      <div className="flex flex-wrap items-center gap-2">
        {phase === "recording"
          ? <><Button onClick={() => { if (recording.current?.state === "recording") recording.current.stop(); }}>Dừng thu</Button><span>{seconds} giây còn lại</span></>
          : <Button disabled={phase === "preparing" || transcribing} onClick={() => void start()}>{phase === "preparing" ? "Đang mở micro…" : "Thu âm"}</Button>}
        {clip && <Button variant="outline" disabled={transcribing} onClick={() => void transcribe()}>
          {transcribing ? "Đang nhận dạng…" : "Gửi bản ghi để tạo transcript"}
        </Button>}
      </div>
      {clip && <audio controls src={clip.url} aria-label="Bản ghi của bạn" />}
      {speed !== null && <div className="flex flex-wrap gap-2 text-sm">
        <span>Tốc độ ước tính {speed} chữ/phút từ transcript nhận dạng</span>
        {baseline === null ? <button type="button" className="underline" onClick={() => {
          try { localStorage.setItem(storageKey, String(speed)); setBaseline(speed); }
          catch { setStatus("Chưa lưu được baseline trên thiết bị."); }
        }}>Dùng làm baseline nói</button> : <span>So với baseline {speed >= baseline ? "+" : ""}{speed - baseline} chữ/phút</span>}
      </div>}
      {status && <p role="status" className="text-sm">{status}</p>}
    </section>
    <AssessmentResponse key={transcript} mode="speaking" taskId={task.id} prompt={task.prompt} recordedText={transcript}
      disabled={transcribing || phase === "recording" || phase === "preparing"} />
  </div>;
}
