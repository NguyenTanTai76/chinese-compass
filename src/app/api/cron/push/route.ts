import { timingSafeEqual } from "node:crypto";
import webpush from "web-push";
import { NextResponse } from "next/server";
import { communityClient } from "@/lib/community-server";
import { nextReminder, pushEndpoint } from "@/lib/community";
import { writeServiceLog } from "@/lib/service-log";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const secret = process.env.PUSH_CRON_SECRET;
  const expected = Buffer.from(`Bearer ${secret ?? ""}`);
  const received = Buffer.from(request.headers.get("authorization") ?? "");
  if (!secret || expected.length !== received.length || !timingSafeEqual(expected, received)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const db = communityClient();
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!db || !publicKey || !privateKey || !subject) return NextResponse.json({ error: "Push unavailable" }, { status: 503 });
  const now = Date.now();
  const { data, error } = await db.from("study_push_devices").select("*").lte("next_send_at", new Date(now).toISOString())
    .order("next_send_at").order("id").limit(24);
  if (error) return NextResponse.json({ error: "Push schedule unavailable" }, { status: 503 });
  let sent = 0;
  let failed = 0;
  for (let index = 0; index < data.length; index += 4) {
    await Promise.all(data.slice(index, index + 4).map(async row => {
      const next = nextReminder(row.reminder_time, now);
      const endpoint = pushEndpoint(row.endpoint);
      if (!next || !endpoint) { failed++; return; }
      const claim = await db.from("study_push_devices").update({ next_send_at: next })
        .eq("id", row.id).eq("next_send_at", row.next_send_at).select("id").maybeSingle();
      if (claim.error) { failed++; return; }
      if (!claim.data) return;
      try {
        await webpush.sendNotification({ endpoint, keys: row.keys }, JSON.stringify({ kind: "study-reminder" }), {
          vapidDetails: { publicKey, privateKey, subject }, TTL: 900, timeout: 4500, topic: "cc-study",
        });
        sent++;
      } catch (reason) {
        const status = (reason as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) {
          await db.from("study_push_devices").delete().eq("id", row.id).eq("next_send_at", next);
        } else { failed++; }
      }
    }));
  }
  await writeServiceLog("push-dispatch", { sent, failed });
  return NextResponse.json({ sent, failed }, { status: failed ? 503 : 200 });
}
