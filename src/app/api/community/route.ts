import { NextResponse } from "next/server";
import { communityClient, communityRanking, communityUser, sameOrigin } from "@/lib/community-server";
import { studyWeek } from "@/lib/community";

export async function GET(request: Request) {
  const user = await communityUser();
  if (!user) return NextResponse.json({ error: "Hãy đăng nhập." }, { status: 401 });
  const db = communityClient();
  if (!db) return NextResponse.json({ error: "Bảng xếp hạng chưa được cấu hình." }, { status: 503 });
  const period = new URL(request.url).searchParams.get("period");
  const start = period === "week" ? studyWeek(Date.now()).start : 0;
  try {
    const [profile, rows] = await Promise.all([
      db.from("leaderboard_members").select("alias").eq("user_id", user.id).maybeSingle(),
      communityRanking(db, start),
    ]);
    if (profile.error) throw profile.error;
    return NextResponse.json({ alias: profile.data?.alias ?? null,
      rows: rows.map(({ user_id, alias, xp }, index) => ({ alias, xp, rank: index + 1, me: user_id === user.id })) });
  } catch {
    return NextResponse.json({ error: "Chưa tải được bảng xếp hạng." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Yêu cầu không hợp lệ." }, { status: 403 });
  const user = await communityUser();
  if (!user) return NextResponse.json({ error: "Hãy đăng nhập." }, { status: 401 });
  const db = communityClient();
  if (!db) return NextResponse.json({ error: "Bảng xếp hạng chưa được cấu hình." }, { status: 503 });
  const body = await request.json().catch(() => null);
  if (body?.enabled === false) {
    const { error } = await db.from("leaderboard_members").delete().eq("user_id", user.id);
    return NextResponse.json(error ? { error: "Chưa rời được bảng xếp hạng." } : { ok: true }, { status: error ? 503 : 200 });
  }
  const alias = typeof body?.alias === "string" ? body.alias.trim().normalize("NFC") : "";
  if (body?.enabled !== true || Array.from(alias).length < 2 || Array.from(alias).length > 32 ||
      !/^[\p{L}\p{N}\p{M} _.-]+$/u.test(alias)) {
    return NextResponse.json({ error: "Tên hiển thị cần 2–32 ký tự chữ hoặc số." }, { status: 400 });
  }
  const joined = await db.rpc("join_community", { owner: user.id, display_name: alias });
  const { error } = joined.error?.code === "PGRST202"
    ? await db.from("leaderboard_members").upsert({ user_id: user.id, alias }, { onConflict: "user_id", defaultToNull: false })
    : joined;
  return NextResponse.json(error ? { error: "Chưa lưu được lựa chọn tham gia." } : { ok: true }, { status: error ? 503 : 200 });
}
