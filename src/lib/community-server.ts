import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export function communityClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
}

export async function communityUser() {
  const db = await createSupabaseServerClient();
  const { data } = await db.auth.getUser();
  return data.user;
}

export function sameOrigin(request: Request) {
  return request.headers.get("origin") === new URL(request.url).origin;
}

type Rank = { user_id: string; alias: string; xp: number };
type Member = Omit<Rank, "xp"> & { joined_at: string };
const pageSize = 200;

async function memberXp(db: SupabaseClient, member: Member, since: number, now: number) {
  const min = Math.max(since, Date.parse(member.joined_at));
  let xp = 0;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await db.from("ProgressEvent").select("event")
      .eq("user_id", member.user_id).in("event->>kind", ["session", "xp"])
      .order("id").range(offset, offset + pageSize - 1);
    if (error) throw error;
    for (const { event } of data) {
      if (typeof event?.at === "number" && event.at >= min && event.at <= now && typeof event.xp === "number") {
        xp += Math.max(0, Math.min(100_000, Math.trunc(event.xp)));
      }
    }
    if (data.length < pageSize) return xp;
  }
}

export async function communityRanking(db: SupabaseClient, since: number): Promise<Rank[]> {
  const rpc = await db.rpc("community_ranking", { start_ms: since });
  if (!rpc.error) return rpc.data as Rank[];
  if (rpc.error.code !== "PGRST202") throw rpc.error;
  const ranks: Rank[] = [];
  const now = Date.now();
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await db.from("leaderboard_members")
      .select("user_id,alias,joined_at").order("user_id").range(offset, offset + pageSize - 1);
    if (error) throw error;
    for (let index = 0; index < data.length; index += 8) {
      const batch = data.slice(index, index + 8) as Member[];
      ranks.push(...await Promise.all(batch.map(async member => ({
        user_id: member.user_id, alias: member.alias, xp: await memberXp(db, member, since, now),
      }))));
    }
    if (data.length < pageSize) break;
  }
  return ranks.sort((a, b) => b.xp - a.xp || a.alias.localeCompare(b.alias) || a.user_id.localeCompare(b.user_id)).slice(0, 20);
}
