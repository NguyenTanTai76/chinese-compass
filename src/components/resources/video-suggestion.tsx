"use client";

import { useState, type FormEvent } from "react";
import { useOnline } from "./resource-tools";

export function VideoSuggestion() {
  const online = useOnline();
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setPending(true);
    try {
      const response = await fetch("/api/resources/suggestions", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      form.reset();
      setStatus("Đề xuất đã vào hàng đợi duyệt.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Chưa gửi được đề xuất.");
    } finally {
      setPending(false);
    }
  }
  return <details className="rounded-xl border bg-card p-4">
    <summary className="cursor-pointer font-semibold">Đề xuất video</summary>
    <form className="mt-3 space-y-3" onSubmit={submit}>
      <label className="grid gap-1 text-sm">URL video
        <input className="rounded-md border bg-background p-2" required type="url" name="url" maxLength={2048} />
      </label>
      <label className="grid gap-1 text-sm">Chủ đề và lý do đề xuất
        <textarea className="rounded-md border bg-background p-2" required name="note" maxLength={300} />
      </label>
      <button disabled={pending || !online} className="rounded-md border px-3 py-1 text-sm">Gửi duyệt</button>
      <p role="status" className="text-sm">{online ? status : "Kết nối mạng để gửi đề xuất."}</p>
    </form>
  </details>;
}
