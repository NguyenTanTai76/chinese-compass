"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { AssessmentResponse, OralPractice } from "@/components/assessment/assessment-response";
import { anchorId, assessmentTimeline, dayDifference, examDeadline, gradePaper, milestones, percent, remaining } from "@/lib/assessment";
import {
  anchorPaper, legacyPapers, modernPapers, tocflPaper, speakingTasks, hskkTasks,
  type OralTask, type Paper,
} from "@/lib/content/assessment";
import { logSession, useStudyState } from "@/lib/progress";
import { useLessonAudio } from "@/lib/use-lesson-audio";
import { exam_rollout as hskRollout } from "../../../../data/hsk-standard.json";

type Attempt = { paper: Paper; deadline: number; milestone: number | null };
const tracks = ["HSK 3.0", "HSK 2.0", "HSK Speaking", "HSKK", "TOCFL"] as const;
type Track = typeof tracks[number];

export default function MockPage() {
  const search = useSearchParams();
  const milestone = search.get("milestone");
  const requestedTrack = search.get("track");
  const initialTrack = requestedTrack === "speaking" ? "HSK Speaking" : requestedTrack === "hskk" ? "HSKK" : "HSK 3.0";
  return <ExamRoom key={`${milestone ?? ""}:${initialTrack}`} milestone={milestone} initialTrack={initialTrack} />;
}

function ExamRoom({ milestone, initialTrack }: { milestone: string | null; initialTrack: Track }) {
  const [track, setTrack] = useState<Track>(initialTrack);
  const [selected, setSelected] = useState("");
  const [attempt, setAttempt] = useState<Attempt>();
  const [oral, setOral] = useState<OralTask>();
  const [now] = useState(() => Date.now());
  const { state } = useStudyState();
  const timeline = assessmentTimeline(state.results);
  const age = timeline.baseline ? dayDifference(timeline.baseline.at, now) : 0;
  const day = milestones.find(value => String(value) === milestone);
  const canStartAnchor = day !== undefined && !timeline.rows.find(row => row.day === day)?.attempt &&
    (day === 0 || Boolean(timeline.baseline) && age >= day);
  const oralOptions = track === "HSK Speaking" ? speakingTasks : track === "HSKK" ? hskkTasks : [];
  const options = track === "HSK 3.0" ? modernPapers : track === "HSK 2.0" ? legacyPapers :
    track === "TOCFL" ? [tocflPaper] : oralOptions;
  const id = options.some(option => option.id === selected) ? selected : options[0].id;

  function start() {
    if (milestone !== null) {
      if (canStartAnchor) setAttempt({ paper: anchorPaper, deadline: examDeadline(anchorPaper.seconds), milestone: day });
      return;
    }
    const option = options.find(item => item.id === id);
    if (!option) return;
    if ("questions" in option) setAttempt({ paper: option, deadline: examDeadline(option.seconds), milestone: null });
    else setOral(option);
  }

  return <div className="mx-auto max-w-4xl space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h1 className="text-2xl font-bold text-primary">Luyện thi</h1>
      <Link className="text-sm underline" href="/assessment">Mốc đánh giá và chứng nhận</Link>
    </header>
    {attempt ? <TimedPaper attempt={attempt} onExit={() => setAttempt(undefined)} />
      : oral ? <><Button variant="outline" size="sm" onClick={() => setOral(undefined)}>Chọn đề khác</Button><OralPractice key={oral.id} task={oral} /></>
      : <section className="space-y-3 rounded-xl border bg-card p-4">
        {milestone !== null ? <>
          <h2 className="font-semibold">{day === 0 ? "Đo baseline" : day !== undefined ? `Đánh giá ngày ${day}` : "Mốc không hợp lệ"}</h2>
          <p className="text-sm">{canStartAnchor ? "Bài đối chiếu gồm 6 câu nghe và đọc, dùng chung cho các mốc." : "Mốc này đã hoàn thành hoặc chưa đến hạn."}</p>
          <Button onClick={start} disabled={!canStartAnchor}>Bắt đầu đo</Button>
          <Link className="ml-3 text-sm underline" href="/hsk-mock">Về chọn đề luyện</Link>
        </> : <>
          <p className="text-sm text-muted-foreground">Đề tự biên soạn để luyện kỹ năng. Thời lượng và điểm trong app dùng cho luyện tập.</p>
          {(track === "HSK 3.0" || track === "HSK 2.0" || track === "HSK Speaking") && <p className="rounded-lg bg-muted p-3 text-sm">
            CTI công bố kỳ thi HSK 3.0 chính thức toàn cầu ngày {hskRollout.official_global_exam_date.split("-").reverse().join("/")}. Hãy kiểm tra phiên bản đề, hình thức thi và yêu cầu phần nói của điểm thi trước khi đăng ký.{" "}
            <a href={hskRollout.announcement_url} className="font-medium text-primary underline" target="_blank" rel="noopener noreferrer">Thông báo CTI</a>
          </p>}
          <div className="flex flex-wrap gap-2 text-sm">
            <label>Loại đề{" "}<select value={track} className="rounded border bg-background p-2" onChange={event => {
              const next = tracks.find(value => value === event.target.value);
              if (next) { setTrack(next); setSelected(""); }
            }}>{tracks.map(value => <option key={value}>{value}</option>)}</select></label>
            <label>Cấp đề{" "}<select value={id} className="rounded border bg-background p-2" onChange={event => setSelected(event.target.value)}>
              {options.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}</select></label>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={start}>Bắt đầu</Button>
            <a className="text-sm underline" href={track === "TOCFL" ? "https://tocfl.edu.tw/" : "https://www.chinesetest.cn/hsk"}
              target="_blank" rel="noopener noreferrer">Thông tin kỳ thi chính thức</a>
          </div>
        </>}
      </section>}
  </div>;
}

function TimedPaper({ attempt, onExit }: { attempt: Attempt; onExit: () => void }) {
  const { paper, deadline, milestone } = attempt;
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [seconds, setSeconds] = useState(() => remaining(deadline, Date.now()));
  const [result, setResult] = useState<ReturnType<typeof gradePaper>>();
  const [timedOut, setTimedOut] = useState(false);
  const [writing, setWriting] = useState("");
  const [saved, setSaved] = useState(false);
  const submitted = useRef(false);
  const { play, stop, playback, error: audioError } = useLessonAudio();
  const question = paper.questions[index];

  const finish = useCallback((expired: boolean) => {
    if (submitted.current) return;
    submitted.current = true;
    stop();
    const score = gradePaper(paper.questions, answers);
    setSaved(logSession({ type: "test", score: score.correct, total: score.total,
      examId: milestone === null ? paper.id : anchorId(milestone), examKind: milestone === null ? "hsk-mock" : "periodic" }, score.correct * 2));
    setTimedOut(expired);
    setResult(score);
  }, [answers, milestone, paper, stop]);

  useEffect(() => {
    if (result) return;
    const timer = window.setInterval(() => {
      const time = remaining(deadline, Date.now());
      setSeconds(time);
      if (!time) finish(true);
    }, 200);
    return () => clearInterval(timer);
  }, [deadline, finish, result]);

  if (result) {
    const weaker = result.parts.listening.correct / Math.max(1, result.parts.listening.total) <
      result.parts.reading.correct / Math.max(1, result.parts.reading.total) ? "listening" : "reading";
    return <div className="space-y-4">
      <section className="space-y-3 rounded-xl border bg-card p-4">
        <h2 className="text-lg font-semibold">Kết quả · {paper.label}</h2>
        <p role="status">{timedOut ? "Hết giờ, đã tự nộp. " : ""}{result.correct}/{result.total} câu đúng · {percent(result.correct, result.total)}%</p>
        {!saved && <p role="status" className="text-sm">Thiết bị chưa lưu được lượt làm bài này.</p>}
        <div className="grid grid-cols-2 gap-3 text-sm">
          <p className="rounded border p-2">Nghe · {result.parts.listening.correct}/{result.parts.listening.total}</p>
          <p className="rounded border p-2">Đọc · {result.parts.reading.correct}/{result.parts.reading.total}</p>
        </div>
        <p className="text-sm">{result.wrong.length ? "Ôn các câu sai và luyện lại kỹ năng có tỷ lệ đúng thấp hơn." : "Bạn đã trả lời đúng tất cả câu."}</p>
        {result.wrong.length > 0 && <Link className="text-sm underline" href={weaker === "listening" ? "/dictation" : "/reading"}>
          Luyện thêm {weaker === "listening" ? "nghe" : "đọc"}
        </Link>}
        {result.wrong.length > 0 && <details className="text-sm">
          <summary className="cursor-pointer">Xem lại câu sai hoặc bỏ trống</summary>
          <ul className="mt-2 space-y-2">{result.wrong.map(item => <li key={item.id} className="rounded border p-2">
            <p lang="zh">{item.text}</p>
            <p>{item.prompt} · Đáp án {item.options[item.correct]}</p>
            <p>{item.explanation}</p>
          </li>)}</ul>
        </details>}
        <Button variant="outline" onClick={onExit}>Chọn đề khác</Button>
      </section>
      {paper.writingTask && <AssessmentResponse mode="writing" taskId={paper.id} prompt={paper.writingTask} recordedText={writing} />}
    </div>;
  }

  function navigate(step: number) {
    if (!remaining(deadline, Date.now())) { finish(true); return; }
    stop();
    setIndex(step);
  }

  return <section className="space-y-4 rounded-xl border bg-card p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="font-semibold">{paper.label}</h2>
      <span className="font-mono" aria-label="Thời gian còn lại">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</span>
    </div>
    <p className="text-sm text-muted-foreground">Câu {index + 1}/{paper.questions.length} · Đã chọn {Object.keys(answers).length} câu</p>
    <div className="space-y-3">
      <p className="font-medium">{question.prompt}</p>
      {question.part === "listening"
        ? <Button variant="outline" onClick={() => playback ? stop() : play([{ key: `assessment-${question.id}`, text: question.text }], 1)}>
          {playback ? "Dừng audio" : "Nghe câu hỏi"}
        </Button>
        : question.text && !question.prompt.includes(question.text) && <p lang="zh" className="hanzi text-xl">{question.text}</p>}
      {audioError && <p role="status" className="text-sm">{audioError}</p>}
      <fieldset className="grid gap-2">
        <legend className="sr-only">Chọn đáp án</legend>
        {question.options.map((choice, position) => <label key={position} className="flex items-center gap-2 rounded border p-2">
          <input type="radio" name={question.id} checked={answers[question.id] === position} onChange={() => {
            if (!remaining(deadline, Date.now())) finish(true);
            else setAnswers(previous => ({ ...previous, [question.id]: position }));
          }} /> {choice}
        </label>)}
      </fieldset>
    </div>
    {paper.writingTask && <details className="space-y-2 rounded border p-3">
      <summary className="cursor-pointer font-medium">Phần viết</summary>
      <p className="text-sm">{paper.writingTask}</p>
      <label className="grid gap-1 text-sm">Bài viết tiếng Trung
        <textarea lang="zh" rows={4} maxLength={3000} value={writing} className="rounded border bg-background p-2"
          onChange={event => {
            if (!remaining(deadline, Date.now())) finish(true);
            else setWriting(event.target.value);
          }} />
      </label>
    </details>}
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" disabled={index === 0} onClick={() => navigate(index - 1)}>Câu trước</Button>
      <Button variant="outline" disabled={index + 1 === paper.questions.length} onClick={() => navigate(index + 1)}>Câu tiếp</Button>
      <Button onClick={() => finish(!remaining(deadline, Date.now()))}>Nộp bài</Button>
    </div>
  </section>;
}
