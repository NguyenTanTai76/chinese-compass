import { NextResponse } from "next/server";
import { createSupabaseServerClient, ensureReviewProfile } from "@/lib/supabase/server";
import { safeReturnPath } from "@/lib/auth/redirect";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const requested = url.searchParams.get("next");
  const next = safeReturnPath(requested);
  const google = url.searchParams.get("flow") === "google";
  const denied = google && (url.searchParams.get("error") === "access_denied" ||
    url.searchParams.get("error_code") === "access_denied");
  const resetMode = url.searchParams.get("flow") === "recovery" ? "recovery" : "invite";
  const failure = new URL("/auth/sign-in", url);
  failure.searchParams.set("error", denied ? "google_cancelled" : google ? "google_failed" : "confirmation");
  if (google) failure.searchParams.set("callbackUrl", next);
  let destination = !code && !google && requested === "/auth/reset-password"
    ? `/auth/reset-password?mode=${resetMode}` : failure.toString();
  if (code) {
    try {
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error && data.user) {
        const googleSession = (google || data.session?.provider_token) &&
          data.user.identities?.some(identity => identity.provider === "google");
        if (googleSession && requested !== "/auth/reset-password") {
          const saved = await ensureReviewProfile(supabase, data.user)
            .then(({ error }) => !error, () => false);
          if (!saved) {
            failure.searchParams.set("error", "google_profile");
            failure.searchParams.set("callbackUrl", next);
            destination = failure.toString();
            await supabase.auth.signOut({ scope: "local" });
          } else {
            destination = next;
          }
        } else {
          destination = requested === "/auth/reset-password" ? "/auth/reset-password?mode=recovery" : next;
        }
      }
    } catch {
      // Return to the form if the provider or database is unreachable.
    }
  }

  const response = NextResponse.redirect(new URL(destination, url));
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
