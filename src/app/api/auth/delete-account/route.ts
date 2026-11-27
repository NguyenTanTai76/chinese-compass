import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const { confirmation } = await request.json();

  if (confirmation !== "DELETE_MY_ACCOUNT") {
    return NextResponse.json({ error: "Xác nhận không đúng" }, { status: 400 });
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

  // Get current user
  const { data: { user }, error: userError } = await supabase.auth.getUser();

  if (userError || !user) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  // Use service role to delete user (requires SUPABASE_SERVICE_ROLE_KEY)
  const serviceSupabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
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

  // Delete user from auth (cascades to profile, reviews, logs via FK)
  const { error: deleteError } = await serviceSupabase.auth.admin.deleteUser(user.id);

  if (deleteError) {
    console.error("Delete user error:", deleteError);
    return NextResponse.json({ error: "Không thể xóa tài khoản" }, { status: 500 });
  }

  // Sign out
  await supabase.auth.signOut();

  return NextResponse.json({ message: "Tài khoản đã được xóa vĩnh viễn" });
}