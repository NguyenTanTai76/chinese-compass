import { NextResponse } from "next/server";
import { getResourceAdmin, recheckResource } from "@/lib/resources/server";
import { providerNames, validateResourceUrl, type Provider, type Resource } from "@/lib/resources/model";
import { VOCAB } from "@/lib/content/vocab";

export async function GET() {
  const db = await getResourceAdmin();
  if (!db) return NextResponse.json({ error: "Cần quyền quản trị Resource Hub." }, { status: 403 });
  const [{ data, error }, suggestions] = await Promise.all([
    db.from("external_resources").select("*, resource_links(target_type,target_key)").order("id").limit(1000),
    db.from("resource_suggestions").select("id,provider,url,note").is("reviewed_at", null).order("created_at").limit(50),
  ]);
  if (error || suggestions.error) return NextResponse.json({ error: "Chưa tải được danh mục tài nguyên." }, { status: 503 });
  const words = new Set(VOCAB.filter(word => word.hskLevel <= 2).map(word => word.hanzi));
  const linked = new Set<string>();
  for (const row of data as Resource[]) {
    if (row.published && row.status === "active" && row.verified_at) {
      for (const link of row.resource_links) {
        if (link.target_type === "word" && words.has(link.target_key)) linked.add(link.target_key);
      }
    }
  }
  return NextResponse.json({ resources: data, suggestions: suggestions.data, coverage: { linked: linked.size, total: words.size } });
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Yêu cầu không hợp lệ." }, { status: 403 });
  }
  const db = await getResourceAdmin();
  if (!db) return NextResponse.json({ error: "Cần quyền quản trị Resource Hub." }, { status: 403 });
  const body = await request.json().catch(() => null);
  const id = typeof body?.id === "string" && /^[0-9a-f-]{36}$/i.test(body.id) ? body.id : null;
  try {
    if (id && body.action === "review-suggestion") {
      const { error } = await db.from("resource_suggestions").update({ reviewed_at: new Date().toISOString() }).eq("id", id);
      if (error) throw error;
      return NextResponse.json({ ok: true });
    }
    if (id && body.action === "check") {
      const { data, error } = await db.from("external_resources").select("*").eq("id", id).single();
      if (error) return NextResponse.json({ error: "Không tìm thấy tài nguyên." }, { status: 404 });
      if (data.provider === "mdbg") {
        return NextResponse.json({ error: "MDBG chỉ hỗ trợ kiểm tra thủ công trên trình duyệt." }, { status: 409 });
      }
      return NextResponse.json(await recheckResource(db, data as Resource));
    }
    if (id && body.action === "confirm-manual") {
      const { data: row, error } = await db.from("external_resources").select("url,provider").eq("id", id).maybeSingle();
      if (error || row?.provider !== "mdbg" || !validateResourceUrl(row.url, row.provider)) {
        return NextResponse.json({ error: "Nguồn này không hỗ trợ xác minh thủ công." }, { status: 409 });
      }
      const checked = new Date().toISOString();
      const { data, error: updated } = await db.from("external_resources")
        .update({ status: "active", checked_at: checked, verified_at: checked, embeddable: false })
        .eq("id", id).eq("url", row.url).select("id").maybeSingle();
      return data && !updated
        ? NextResponse.json({ ok: true })
        : NextResponse.json({ error: "Chưa lưu được kết quả xác minh." }, { status: 409 });
    }
    if (id && ["publish", "hide"].includes(body.action)) {
      let query = db.from("external_resources").update({ published: body.action === "publish" }).eq("id", id);
      if (body.action === "publish") query = query.eq("status", "active").not("verified_at", "is", null);
      const { data, error } = await query.select("id").maybeSingle();
      if (error || !data) return NextResponse.json({ error: "Hãy xác minh tài nguyên trước khi xuất bản." }, { status: 409 });
      return NextResponse.json({ ok: true });
    }
    if (body?.action !== "save") return NextResponse.json({ error: "Thao tác không hợp lệ." }, { status: 400 });
    const field = (key: string, length = 200) => typeof body[key] === "string" ? body[key].trim().slice(0, length) : "";
    const provider = field("provider") as Provider;
    const url = field("url", 2048);
    const title = field("title");
    const attribution = field("attribution");
    const license_terms = field("license_terms");
    const target_type = field("target_type");
    const target_key = field("target_key", 100);
    const video = provider === "youtube" || provider === "bilibili";
    const duration = Number(body.duration_seconds);
    const level = Number(body.level);
    const start = Number(body.start_seconds) || null;
    const end = Number(body.end_seconds) || null;
    const malformedRange = start !== null && (!Number.isInteger(start) || start < 0 || start >= duration) ||
      end !== null && (!Number.isInteger(end) || end <= (start ?? 0) || end > duration);
    if (!title || !attribution || !license_terms || !Object.hasOwn(providerNames, provider) ||
      !validateResourceUrl(url, provider) || !["word", "sound", "grammar", "topic"].includes(target_type) ||
      !target_key || (video && (!Number.isInteger(duration) || duration < 1 || duration > 600 || malformedRange)) ||
      (level && (!Number.isInteger(level) || level < 1 || level > 9))) {
      return NextResponse.json({ error: "Kiểm tra URL, chủ đề, nguồn, điều khoản và thời lượng." }, { status: 400 });
    }
    const values = { provider, url, title, attribution, license_terms, type: video ? "video" : "reference",
      lang: field("lang", 12) || "zh", skill: field("skill", 40), level: level || null,
      topic_tags: field("topic_tags").split(",").map((s: string) => s.trim()).filter(Boolean),
      duration_seconds: video ? duration : null, start_seconds: video ? start : null, end_seconds: video ? end : null,
      status: "pending", verified_at: null, checked_at: null, embeddable: false, published: false };
    const { error } = await db.rpc("save_resource_draft", { resource_id_arg: id, draft: values, target_type_arg: target_type, target_key_arg: target_key });
    if (error?.code === "PGRST202") {
      // Older databases have the tables before the transactional draft RPC.
      // Keep the resource unpublished until the target link has been saved.
      const query = db.from("external_resources");
      const { data: saved, error: writeError } = await (id
        ? query.update(values).eq("id", id)
        : query.insert(values)).select("id").single();
      if (writeError || !saved) throw writeError ?? new Error("Missing draft");
      const { error: linkError } = await db.from("resource_links").upsert({
        resource_id: saved.id, target_type, target_key,
      }, { onConflict: "resource_id,target_type,target_key", ignoreDuplicates: true });
      if (linkError) {
        if (!id) await db.from("external_resources").delete().eq("id", saved.id).eq("published", false);
        throw linkError;
      }
    } else if (error) {
      throw error;
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Không lưu được tài nguyên. Kiểm tra URL trùng hoặc kết nối cơ sở dữ liệu." }, { status: 503 });
  }
}
