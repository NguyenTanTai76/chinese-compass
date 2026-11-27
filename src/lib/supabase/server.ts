import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { cookies } from "next/headers";

export async function createSupabaseServerClient(): Promise<SupabaseClient> {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll(cookies) {
          try {
            for (const { name, value, options } of cookies) cookieStore.set(name, value, options);
          } catch {
            // Middleware handles refresh when rendering a read-only Server Component.
          }
        },
      },
    },
  );
}

export function ensureReviewProfile(supabase: SupabaseClient, user: User) {
  const identity = user.identities?.find(identity => identity.provider === "google");
  const metadata = identity?.identity_data;
  const name: unknown = metadata?.full_name ?? metadata?.name;
  const avatar: unknown = metadata?.avatar_url ?? metadata?.picture;
  return supabase.from("Profile").upsert(
    {
      user_id: user.id,
      email: user.email ?? user.id,
      name: typeof name === "string" ? name : null,
      avatar_url: typeof avatar === "string" && avatar.startsWith("https://") ? avatar : null,
    },
    { onConflict: "user_id", ignoreDuplicates: true },
  );
}
