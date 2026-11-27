import { NextResponse } from "next/server";
import { communityClient, communityUser, sameOrigin } from "@/lib/community-server";
import { nextReminder, pushEndpoint } from "@/lib/community";

export async function GET() {
  const key = process.env.VAPID_PUBLIC_KEY;
  return NextResponse.json({ publicKey: key && process.env.VAPID_PRIVATE_KEY && process.env.VAPID_SUBJECT ? key : null });
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Yêu cầu không hợp lệ." }, { status: 403 });
  const user = await communityUser();
  if (!user) return NextResponse.json({ error: "Hãy đăng nhập." }, { status: 401 });
  const db = communityClient();
  if (!db) return NextResponse.json({ error: "Nhắc học chưa được cấu hình." }, { status: 503 });
  const body = await request.json().catch(() => null);
  const endpoint = pushEndpoint(body?.endpoint);
  if (!endpoint) return NextResponse.json({ error: "Địa chỉ push chưa hợp lệ." }, { status: 400 });
  if (body.action === "remove") {
    const { error } = await db.from("study_push_devices").delete().eq("user_id", user.id).eq("endpoint", endpoint);
    return NextResponse.json(error ? { error: "Chưa tắt được nhắc học." } : { ok: true }, { status: error ? 503 : 200 });
  }
  if (body.action === "status") {
    const { data, error } = await db.from("study_push_devices").select("reminder_time")
      .eq("user_id", user.id).eq("endpoint", endpoint).maybeSingle();
    return NextResponse.json(error ? { error: "Chưa đọc được lịch nhắc." } : { time: data?.reminder_time ?? null },
      { status: error ? 503 : 200 });
  }
  if (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY || !process.env.VAPID_SUBJECT) {
    return NextResponse.json({ error: "Nhắc học chưa được cấu hình." }, { status: 503 });
  }
  const time = typeof body.time === "string" ? body.time : "";
  const next = nextReminder(time, Date.now());
  const auth = body.keys?.auth;
  const p256dh = body.keys?.p256dh;
  if (body.action !== "subscribe" || !next || typeof auth !== "string" || !/^[\w-]{22}$/.test(auth) ||
      typeof p256dh !== "string" || !/^[\w-]{87}$/.test(p256dh)) {
    return NextResponse.json({ error: "Đăng ký push hoặc giờ nhắc chưa hợp lệ." }, { status: 400 });
  }
  const { error } = await db.from("study_push_devices").upsert({ user_id: user.id, endpoint,
    keys: { auth, p256dh }, reminder_time: time, next_send_at: next }, { onConflict: "endpoint" });
  return NextResponse.json(error ? { error: "Chưa lưu được giờ nhắc trên thiết bị." } : { ok: true }, { status: error ? 503 : 200 });
}
