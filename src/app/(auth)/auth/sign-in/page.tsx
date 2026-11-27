import { Suspense } from "react";
import { SignInForm } from "./sign-in-form";

async function googleAvailable() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return false;
  try {
    const response = await fetch(new URL("/auth/v1/settings", url), {
      headers: { apikey: key }, next: { revalidate: 60 }, signal: AbortSignal.timeout(3500),
    });
    return response.ok && (await response.json()).external?.google === true;
  } catch {
    return false;
  }
}

export default async function SignInPage() {
  const googleEnabled = await googleAvailable();
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Đang tải...</div>}>
      <SignInForm googleEnabled={googleEnabled} />
    </Suspense>
  );
}
