import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { seedResources } from "@/lib/resources/seed";
import { validateResourceUrl, type Resource } from "@/lib/resources/model";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const key = searchParams.get("key")?.trim();
  const type = searchParams.get("type") ?? "word";
  const level = Number(searchParams.get("level") ?? 0);
  if (!Number.isInteger(level) || level < 0 || level > 9) {
    return NextResponse.json({ resources: [] }, { status: 400 });
  }
  if (key && (key.length > 100 || !["word", "sound", "grammar", "topic"].includes(type))) {
    return NextResponse.json({ resources: [] }, { status: 400 });
  }
  const seed = seedResources.filter(row => (!level || row.level === level) && (key
    ? row.resource_links.some(link => link.target_type === type && link.target_key === key)
    : row.type === "video"));
  try {
    const client = await createSupabaseServerClient();
    let query = client.from("external_resources")
      .select(key ? "*, resource_links!inner(target_type,target_key)" : "*, resource_links(target_type,target_key)")
      .eq("published", true);
    if (key) query = query.eq("resource_links.target_type", type).eq("resource_links.target_key", key);
    else query = query.eq("type", "video");
    if (level) query = query.eq("level", level);
    const { data, error } = await query.order("level").order("id").limit(100);
    if (!error) {
      const stored = (data ?? []) as Resource[];
      return NextResponse.json({ resources: stored.filter(row =>
        row.status === "active" && row.verified_at && validateResourceUrl(row.url, row.provider)) });
    }
    if (error.code === "42P01" || error.code === "PGRST205") return NextResponse.json({ resources: seed });
  } catch {
    // Keep lessons usable while the catalog is temporarily unreachable.
  }
  return NextResponse.json({ resources: [] }, { status: 503 });
}
