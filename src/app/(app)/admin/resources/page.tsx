"use client";

import { useEffect, useState, type FormEvent } from "react";
import { providerNames, type Resource } from "@/lib/resources/model";

const endpoint = "/api/admin/resources";
type Suggestion = { id: string; provider: "youtube" | "bilibili"; url: string; note: string };
type Catalog = { resources: Resource[]; suggestions: Suggestion[]; coverage: { linked: number; total: number } };

async function loadCatalog(signal?: AbortSignal): Promise<Catalog> {
  const response = await fetch(endpoint, { cache: "no-store", signal });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}

export default function ResourceAdminPage() {
  const [catalog, setCatalog] = useState<Catalog>();
  const [editing, setEditing] = useState<Resource>();
  const [suggestion, setSuggestion] = useState<Suggestion>();
  const [status, setStatus] = useState("Đang tải danh mục…");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void loadCatalog(controller.signal).then(result => {
      setCatalog(result);
      setStatus("");
    }).catch(error => { if (!controller.signal.aborted) setStatus(error.message); });
    return () => controller.abort();
  }, []);

  async function mutate(body: object) {
    setPending(true);
    try {
      const response = await fetch(endpoint, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setCatalog(await loadCatalog());
      setStatus(result.status ? `Trạng thái kiểm tra: ${result.status}` : "Đã lưu thay đổi.");
      return true;
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Không thực hiện được thao tác.");
      return false;
    } finally {
      setPending(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    if (await mutate({ ...fields, id: editing?.id, action: "save" })) {
      form.reset();
      setEditing(undefined);
      setSuggestion(undefined);
    }
  }

  return <div className="mx-auto max-w-4xl space-y-4">
    <h1 className="text-2xl font-bold text-primary">Quản trị Resource Hub</h1>
    <p role="status" className="text-sm">{status}</p>
    {catalog && <>
      <p>HSK 1–2 có liên kết đang hoạt động · {catalog.coverage.linked}/{catalog.coverage.total}</p>
      <form key={editing?.id ?? suggestion?.id ?? "new"} onSubmit={save} className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2">
        <h2 className="font-semibold sm:col-span-2">{editing ? "Sửa tài nguyên" : "Thêm tài nguyên"}</h2>
        <label className="grid gap-1 text-sm">Nhà cung cấp
          <select name="provider" defaultValue={editing?.provider ?? suggestion?.provider ?? "youtube"} className="rounded border bg-background p-2">
            {Object.entries(providerNames).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm">Loại liên kết
          <select name="target_type" defaultValue={editing?.resource_links[0]?.target_type ?? "word"} className="rounded border bg-background p-2">
            <option value="word">Từ</option><option value="sound">Âm</option><option value="grammar">Ngữ pháp</option><option value="topic">Chủ đề</option>
          </select>
        </label>
        {([
          ["title", "Tiêu đề", editing?.title, true], ["url", "Liên kết", editing?.url ?? suggestion?.url, true],
          ["attribution", "Tên nguồn hoặc kênh", editing?.attribution, true], ["license_terms", "Giấy phép hoặc điều khoản", editing?.license_terms, true],
          ["target_key", "Từ hoặc mã bài", editing?.resource_links[0]?.target_key, true], ["lang", "Mã ngôn ngữ", editing?.lang ?? "zh", false],
          ["level", "Cấp HSK", editing?.level, false], ["skill", "Kỹ năng", editing?.skill, false],
          ["topic_tags", "Chủ đề, cách nhau bằng dấu phẩy", editing?.topic_tags.join(","), false],
          ["duration_seconds", "Thời lượng video (giây)", editing?.duration_seconds, false],
          ["start_seconds", "Bắt đầu (giây)", editing?.start_seconds, false], ["end_seconds", "Kết thúc (giây)", editing?.end_seconds, false],
        ] as const).map(([name, label, value, required]) => <label key={name} className="grid gap-1 text-sm">{label}
          <input className="rounded border bg-background p-2" name={name} defaultValue={value ?? ""} required={required} />
        </label>)}
        <div className="flex gap-2">
          <button disabled={pending} className="rounded border px-3 py-1">Lưu bản nháp</button>
          {editing && <button type="button" disabled={pending} className="underline" onClick={() => setEditing(undefined)}>Hủy sửa</button>}
        </div>
      </form>
      {catalog.suggestions.length > 0 && <section className="space-y-2 rounded-xl border bg-card p-4 text-sm">
        <h2 className="font-semibold">Đề xuất chờ duyệt</h2>
        {catalog.suggestions.map(row => <div key={row.id} className="space-y-1 border-t pt-2">
          <p>{providerNames[row.provider]} · {row.note}</p>
          <div className="flex gap-3">
            <a className="underline" href={row.url} target="_blank" rel="noopener noreferrer">Mở video</a>
            <button disabled={pending} className="underline" onClick={() => { setEditing(undefined); setSuggestion(row); }}>Dùng để tạo bản nháp</button>
            <button disabled={pending} className="underline" onClick={() => void mutate({ action: "review-suggestion", id: row.id })}>Đánh dấu đã xử lý</button>
          </div>
        </div>)}
      </section>}
      <ul className="space-y-2">
        {catalog.resources.map(row => <li key={row.id} className="space-y-2 rounded-lg border bg-card p-3 text-sm">
          <p className="font-semibold">{row.title}</p>
          <p>{providerNames[row.provider]} · {row.status} · {row.published ? "Đã duyệt" : "Bản nháp"}</p>
          <p>Kiểm tra lần cuối {row.checked_at ? new Date(row.checked_at).toLocaleString("vi-VN") : "—"}</p>
          <div className="flex flex-wrap gap-3">
            <button disabled={pending} className="underline" onClick={() => { setSuggestion(undefined); setEditing(row); }}>Sửa</button>
            <button disabled={pending} className="underline" onClick={() => void mutate({ action: row.provider === "mdbg" ? "confirm-manual" : "check", id: row.id })}>
              {row.provider === "mdbg" ? "Tôi đã mở và xác minh URL" : "Xác minh lại"}
            </button>
            <button disabled={pending || (!row.published && row.status !== "active")} className="underline"
              onClick={() => void mutate({ action: row.published ? "hide" : "publish", id: row.id })}>{row.published ? "Ẩn" : "Duyệt và xuất bản"}</button>
          </div>
        </li>)}
      </ul>
    </>}
  </div>;
}
