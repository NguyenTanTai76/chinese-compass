import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { resourceAdminClient, recheckResource } from "@/lib/resources/server";
import type { Resource } from "@/lib/resources/model";

export async function POST(request: Request) {
  const secret = process.env.RESOURCE_CRON_SECRET;
  const expected = Buffer.from(`Bearer ${secret ?? ""}`);
  const received = Buffer.from(request.headers.get("authorization") ?? "");
  if (!secret || received.length !== expected.length || !timingSafeEqual(received, expected)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const client = resourceAdminClient();
  if (!client) return NextResponse.json({ error: "Resource database unavailable" }, { status: 503 });
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const due = () => client.from("external_resources").select("*")
    .eq("published", true).or(`checked_at.is.null,checked_at.lt.${cutoff}`)
    .order("checked_at", { nullsFirst: true }).order("id");
  // At most one MDBG request per run respects its published crawl delay.
  const [dictionary, other] = await Promise.all([
    due().eq("provider", "mdbg").limit(1),
    due().neq("provider", "mdbg").limit(11),
  ]);
  if (dictionary.error || other.error) return NextResponse.json({ error: "Could not list resources" }, { status: 503 });
  const data = [...(dictionary.data ?? []), ...(other.data ?? [])];
  const results = [];
  for (let start = 0; start < data.length; start += 3) {
    results.push(...await Promise.allSettled((data.slice(start, start + 3) as Resource[]).map(row => recheckResource(client, row))));
  }
  const failed = results.filter(result => result.status === "rejected").length;
  return NextResponse.json({ checked: results.length - failed, failed }, { status: failed ? 503 : 200 });
}
