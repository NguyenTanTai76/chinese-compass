import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function removeDiaryFiles(service: SupabaseClient, userId: string) {
  const bucket = service.storage.from("voice-diary");
  const paths: string[] = [];
  const folders = [userId];
  while (folders.length) {
    const folder = folders.pop()!;
    for (let offset = 0; ; offset += 100) {
      const { data, error } = await bucket.list(folder, { limit: 100, offset, sortBy: { column: "name", order: "asc" } });
      if (error) throw error;
      for (const row of data) {
        const path = `${folder}/${row.name}`;
        if (row.id === null) folders.push(path);
        else paths.push(path);
      }
      if (data.length < 100) break;
    }
  }
  for (let index = 0; index < paths.length; index += 100) {
    const { error } = await bucket.remove(paths.slice(index, index + 100));
    if (error) throw error;
  }
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Yêu cầu không hợp lệ" }, { status: 403 });
  }
  const body = await request.json().catch(() => null);
  if (body?.confirmation !== "DELETE_MY_ACCOUNT") {
    return NextResponse.json({ error: "Xác nhận không đúng" }, { status: 400 });
  }
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ error: "Dịch vụ xóa tài khoản chưa sẵn sàng" }, { status: 503 });
  const service = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  try {
    await removeDiaryFiles(service, user.id);
    const { error } = await service.auth.admin.deleteUser(user.id);
    if (error) throw error;
  } catch {
    return NextResponse.json({ error: "Chưa xóa được toàn bộ dữ liệu. Hãy thử lại." }, { status: 503 });
  }
  await supabase.auth.signOut({ scope: "local" });
  return NextResponse.json({ message: "Tài khoản đã được xóa vĩnh viễn" });
}
