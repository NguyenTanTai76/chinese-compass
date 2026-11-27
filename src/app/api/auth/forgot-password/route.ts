import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const { email } = await request.json();
  
  if (!email) {
    return NextResponse.json({ error: "Email là bắt buộc" }, { status: 400 });
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          cookieStore.set({ name, value, ...options });
        },
        remove(name: string, options: CookieOptions) {
          cookieStore.set({ name, value: "", ...options });
        },
      },
    }
  );

  const callback = new URL("/auth/callback", request.url);
  callback.searchParams.set("next", "/auth/reset-password");
  callback.searchParams.set("flow", "recovery");
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: callback.toString() });

  if (error) {
    console.error("Password reset error:", error);
    return NextResponse.json({ error: "Không thể gửi email đặt lại mật khẩu" }, { status: 500 });
  }

  return NextResponse.json({ message: "Đã gửi email đặt lại mật khẩu. Vui lòng kiểm tra hộp thư." });
}
