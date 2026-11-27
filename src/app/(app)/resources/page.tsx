"use client";

import Link from "next/link";
import { useState } from "react";
import { ReferenceVideos, ResourceMenu } from "@/components/resources/resource-tools";
import { VideoSuggestion } from "@/components/resources/video-suggestion";
import { segmentText } from "@/lib/segment";
import { speakChinese } from "@/lib/speech";
import { saveCard } from "@/lib/progress";
import { VOCAB_MAP } from "@/lib/content/vocab";
import { useAuth } from "@/lib/auth/context";

export default function ResourceHubPage() {
  const { user } = useAuth();
  const [level, setLevel] = useState(0);
  const [topic, setTopic] = useState("");
  const [draft, setDraft] = useState("");
  const [transcript, setTranscript] = useState("");
  const [word, setWord] = useState("");
  const [notice, setNotice] = useState("");
  return <div className="mx-auto max-w-3xl space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h1 className="text-2xl font-bold text-primary">Resource Hub</h1>
      <div className="flex gap-3 text-sm">
        <Link href="/resources/licenses" className="underline">Giấy phép và điều khoản</Link>
        {user?.app_metadata.resource_admin === true && <Link href="/admin/resources" className="underline">Quản trị</Link>}
        {(user?.app_metadata.content_admin === true || user?.app_metadata.resource_admin === true) &&
          <Link href="/admin/content" className="underline">Duyệt học liệu</Link>}
      </div>
    </header>
    <div className="flex flex-wrap gap-3">
    <label className="text-sm">Cấp HSK{" "}
      <select className="rounded-md border bg-background p-1" value={level} onChange={event => setLevel(Number(event.target.value))}>
        <option value={0}>Tất cả</option>{Array.from({ length: 9 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
      </select>
    </label>
    <label className="text-sm">Chủ đề{" "}
      <select className="rounded-md border bg-background p-1" value={topic} onChange={event => setTopic(event.target.value)}>
        <option value="">Tất cả</option><option value="pronunciation">Phát âm</option><option value="greetings">Chào hỏi</option>
      </select>
    </label>
    </div>
    <ReferenceVideos level={level} target={topic ? { target_type: "topic", target_key: topic } : undefined} />
    <VideoSuggestion />
    <section className="space-y-3 rounded-xl border bg-card p-4">
      <h2 className="font-semibold">Học với transcript của bạn</h2>
      <label className="grid gap-2 text-sm">Dán văn bản tiếng Trung bạn được phép sử dụng
        <textarea className="min-h-28 rounded-md border bg-background p-2" maxLength={2000} value={draft}
          onChange={event => setDraft(event.target.value)} />
      </label>
      <button className="rounded-md border px-3 py-1 text-sm" disabled={!draft.trim()} onClick={() => { setTranscript(draft.trim()); setWord(""); }}>Tạo bài luyện</button>
      {transcript && <>
        <p className="whitespace-pre-wrap text-lg leading-loose" lang="zh">
          {segmentText(transcript).map((item, index) => /\p{Script=Han}/u.test(item.text)
            ? <button key={index} type="button" className="rounded px-0.5 hover:bg-muted" onClick={() => { setWord(item.text); setNotice(""); }}>{item.text}</button>
            : <span key={index}>{item.text}</span>)}
        </p>
        {word && <ResourceMenu key={word} word={word} label={`Nghe / Tra thêm · ${word}`} />}
        {word && VOCAB_MAP[word] && <button className="rounded-md border px-3 py-1 text-sm"
          onClick={() => setNotice(saveCard(VOCAB_MAP[word]) ? "Đã lưu từ." : "Từ đã lưu hoặc chưa lưu được.")}>Lưu {word}</button>}
        {notice && <p role="status" className="text-sm">{notice}</p>}
        <button className="rounded-md border px-3 py-1 text-sm" onClick={() => void speakChinese(transcript, 0.8)}>Nghe và nói nhại</button>
      </>}
    </section>
  </div>;
}

