import { createClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { checkResource } from "./check";
import type { Resource } from "./model";

export function resourceAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function getResourceAdmin() {
  const auth = await createSupabaseServerClient();
  const { data: { user } } = await auth.auth.getUser();
  if (user?.app_metadata.resource_admin !== true) return null;
  return resourceAdminClient();
}

export async function recheckResource(client: NonNullable<ReturnType<typeof resourceAdminClient>>, row: Resource) {
  const result = await checkResource(row);
  let update = client.from("external_resources").update(result).eq("id", row.id)
    .eq("url", row.url).eq("title", row.title).eq("status", row.status);
  update = row.checked_at ? update.eq("checked_at", row.checked_at) : update.is("checked_at", null);
  const { error } = await update;
  if (error) throw error;
  return result;
}
