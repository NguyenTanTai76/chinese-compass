"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, AlertCircle, CheckCircle, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [validToken, setValidToken] = useState<boolean>();

  useEffect(() => {
    const mode = searchParams.get("mode");
    if (mode === "invite" || mode === "recovery") {
      let active = true;
      void (async () => {
        const auth = createSupabaseBrowserClient().auth;
        const fragment = new URLSearchParams(window.location.hash.slice(1));
        const accessToken = fragment.get("access_token");
        const refreshToken = fragment.get("refresh_token");
        if (fragment.get("type") === mode && accessToken && refreshToken) {
          window.history.replaceState(null, "", window.location.pathname + window.location.search);
          const result = await auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
          const user = result.data.user;
          if (active) setValidToken(!result.error && Boolean(user && (mode === "recovery" || user.app_metadata.resource_admin === true)));
        } else {
          const { data } = await auth.getUser();
          if (active) setValidToken(Boolean(data.user && (mode === "recovery" || data.user.app_metadata.resource_admin === true)));
        }
      })().catch(() => { if (active) setValidToken(false); });
      return () => { active = false; };
    }
    const token = searchParams.get("token");
    const type = searchParams.get("type");
    setValidToken(Boolean(token && type === "recovery"));
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validToken) return;
    if (password !== confirmPassword) {
      setStatus("error");
      setMessage("Mật khẩu xác nhận không khớp.");
      return;
    }
    if (password.length < 8) {
      setStatus("error");
      setMessage("Mật khẩu phải có ít nhất 8 ký tự.");
      return;
    }

    setLoading(true);
    setStatus("idle");
    setMessage("");

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Có lỗi xảy ra");
      setStatus("success");
      setMessage(data.message || "Đặt lại mật khẩu thành công. Đang chuyển hướng…");
      setTimeout(() => router.push("/auth/sign-in"), 2000);
    } catch (err: unknown) {
      setStatus("error");
      setMessage(err instanceof Error ? err.message : "Có lỗi xảy ra, vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  if (validToken === undefined) return <p role="status">Đang xác minh liên kết…</p>;

  if (!validToken) {
    return (
      <div className="mx-auto max-w-md p-4 md:p-8 text-center">
        <div className="rounded-lg bg-red-50 border border-red-200 p-4">
          <AlertCircle className="h-8 w-8 text-red-600 mx-auto mb-2" />
          <p className="text-red-800">Liên kết đặt mật khẩu không hợp lệ hoặc đã hết hạn.</p>
          <Link href="/auth/forgot-password" className="mt-4 inline-block text-sm text-primary underline">
            Yêu cầu link mới
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md p-4 md:p-8">
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold">Đặt lại mật khẩu</h1>
        <p className="text-muted-foreground mt-2">Nhập mật khẩu mới cho tài khoản của bạn.</p>
      </div>

      {status === "success" ? (
        <div className="rounded-lg bg-green-50 border border-green-200 p-4 text-center">
          <CheckCircle className="h-8 w-8 text-green-600 mx-auto mb-2" />
          <p className="text-green-800">{message}</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {status === "error" && (
            <div className="rounded-lg bg-red-50 border border-red-200 p-3 flex items-center gap-2 text-red-800 text-sm">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              <span>{message}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="password">Mật khẩu mới</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Ít nhất 8 ký tự"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-10 pr-10"
                required
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword">Xác nhận mật khẩu</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="confirmPassword"
                type={showPassword ? "text" : "password"}
                placeholder="Nhập lại mật khẩu"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="pl-10"
                required
                disabled={loading}
              />
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={loading} size="lg">
            {loading ? "Đang xử lý…" : "Đặt lại mật khẩu"}
          </Button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Nhớ mật khẩu? <Link href="/auth/sign-in" className="text-primary underline">Đăng nhập</Link>
      </p>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md p-4 md:p-8"><div className="animate-spin rounded-full h-8 w-8 border-4 border-primary border-t-transparent mx-auto" /></div>}>
      <ResetPasswordContent />
    </Suspense>
  );
}
