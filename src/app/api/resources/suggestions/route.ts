import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { resourceAdminClient } from "@/lib/resources/server";
import { validateResourceUrl } from "@/lib/resources/model";

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Yêu cầu không hợp lệ." }, { status: 403 });
  }
  const auth = await createSupabaseServerClient();
  const { data: { user } } = await auth.auth.getUser();
  if (!user) return NextResponse.json({ error: "Hãy đăng nhập để đề xuất video." }, { status: 401 });
  const body = await request.json().catch(() => null);
  const note = typeof body?.note === "string" ? body.note.trim() : "";
  const url = typeof body?.url === "string" && body.url.length <= 2048 ? body.url.trim() : "";
  const provider = validateResourceUrl(url, "youtube") ? "youtube" : validateResourceUrl(url, "bilibili") ? "bilibili" : null;
  if (!provider || !note || note.length > 300) {
    return NextResponse.json({ error: "Hãy nhập liên kết video YouTube hoặc Bilibili và chủ đề ngắn." }, { status: 400 });
  }
  const db = resourceAdminClient();
  if (!db) return NextResponse.json({ error: "Danh mục chưa sẵn sàng." }, { status: 503 });
  const { error } = await db.from("resource_suggestions").upsert({ submitter_id: user.id, provider, url, note },
    { onConflict: "submitter_id,url", ignoreDuplicates: true });
  if (error) return NextResponse.json({ error: "Chưa gửi được đề xuất." }, { status: 503 });
  return NextResponse.json({ ok: true });
}
