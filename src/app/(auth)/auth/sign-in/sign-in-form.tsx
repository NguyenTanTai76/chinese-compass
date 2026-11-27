"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, BookOpen, Compass, Eye, EyeOff, Mic } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth/context";
import { safeReturnPath } from "@/lib/auth/redirect";

function authMessage(error: unknown) {
  const code = (error as { code?: string } | null)?.code;
  if (code === "invalid_credentials") return "Email hoặc mật khẩu chưa đúng.";
  if (code === "email_not_confirmed") return "Hãy mở email xác nhận tài khoản trước khi đăng nhập.";
  if (code === "over_email_send_rate_limit" || code === "over_request_rate_limit") return "Bạn đã thử nhiều lần. Vui lòng đợi một lúc rồi thử lại.";
  if (code === "email_address_not_authorized") return "Dịch vụ email của dự án hiện chưa thể gửi thư đến địa chỉ này.";
  if (code === "weak_password") return "Mật khẩu chưa đáp ứng yêu cầu bảo mật.";
  if (code === "user_already_exists") return "Email này đã có tài khoản. Hãy đăng nhập hoặc đặt lại mật khẩu.";
  return "Chưa thể hoàn tất. Kiểm tra kết nối và thử lại.";
}

export function SignInForm({ googleEnabled }: { googleEnabled: boolean }) {
  const params = useSearchParams();
  const destination = safeReturnPath(params.get("callbackUrl"));
  const { signIn, signUp, signInWithOAuth, loading } = useAuth();
  const [signup, setSignup] = useState(params.get("mode") === "signup");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(params.get("error") === "confirmation"
    ? "Liên kết xác nhận đã hết hạn hoặc không thuộc trình duyệt đã yêu cầu." : "");
  const [notice, setNotice] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get("email") ?? "").trim();
    const password = String(fields.get("password") ?? "");
    setError("");
    setNotice("");
    if (signup && password !== fields.get("confirmPassword")) {
      setError("Hai mật khẩu chưa khớp.");
      return;
    }
    setBusy(true);
    try {
      if (signup) {
        const result = await signUp(email, password, destination);
        if (result.error) throw result.error;
        if (!result.signedIn) {
          setNotice("Hãy kiểm tra hộp thư để xác nhận tài khoản rồi quay lại đăng nhập.");
          return;
        }
      } else {
        const result = await signIn(email, password);
        if (result.error) throw result.error;
      }
      window.location.replace(destination);
    } catch (reason) {
      setError(authMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setBusy(true);
    setError("");
    try {
      const { error } = await signInWithOAuth("google", destination);
      if (error) throw error;
    } catch {
      setError("Chưa thể mở đăng nhập Google. Bạn có thể tiếp tục bằng email.");
      setBusy(false);
    }
  }

  return <main className="mx-auto grid min-h-dvh max-w-7xl content-start items-center gap-5 px-5 py-5 md:grid-cols-2 md:content-center md:gap-8 md:px-10 md:py-7">
    <section className="rounded-2xl bg-[#103d2e] p-4 text-white md:min-h-[36rem] md:rounded-[2rem] md:p-12">
      <Link href="/" className="inline-flex items-center gap-3 font-semibold">
        <span className="grid size-10 place-items-center rounded-xl bg-white/15"><Compass size={21} aria-hidden /></span>
        Chinese Compass
      </Link>
      <div className="mt-24 hidden md:block">
        <p lang="zh" className="hanzi text-4xl text-[#a9dcc7] sm:text-6xl">每天一点进步</p>
        <h2 className="mt-4 max-w-sm text-3xl font-semibold tracking-tight sm:text-4xl">Tiến bộ mỗi ngày, nói tự tin hơn.</h2>
        <ul className="mt-8 hidden space-y-4 text-sm text-[#d8eee4] md:block">
          <li className="flex items-center gap-3"><Mic size={18} aria-hidden /> Luyện nói theo lộ trình của bạn</li>
          <li className="flex items-center gap-3"><BookOpen size={18} aria-hidden /> Tiếp tục đúng bài đang học</li>
        </ul>
      </div>
    </section>
    <section className="mx-auto w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-9">
      <h1 className="text-3xl font-bold tracking-tight">{signup ? "Tạo tài khoản" : "Đăng nhập"}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{signup ? "Dùng email của bạn để bắt đầu học." : "Tiếp tục lộ trình học tiếng Trung của bạn."}</p>
      <form onSubmit={submit} className="mt-7 space-y-4">
        {error && <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">{error}</p>}
        {notice && <p role="status" className="rounded-xl bg-muted p-3 text-sm text-foreground">{notice}</p>}
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" autoComplete="email" required disabled={busy} className="h-12" />
        </div>
        <div className="space-y-2">
          <div className="flex flex-wrap justify-between gap-2">
            <Label htmlFor="password">Mật khẩu</Label>
            {!signup && <Link href="/auth/forgot-password" className="text-sm font-medium text-primary hover:underline">Quên mật khẩu?</Link>}
          </div>
          <div className="relative">
            <Input id="password" name="password" type={visible ? "text" : "password"} autoComplete={signup ? "new-password" : "current-password"} minLength={signup ? 8 : undefined} required disabled={busy} className="h-12 pr-12" />
            <button type="button" aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"} onClick={() => setVisible(!visible)} className="absolute inset-y-0 right-0 grid w-12 place-items-center text-muted-foreground">
              {visible ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>
        {signup && <div className="space-y-2">
          <Label htmlFor="confirmPassword">Xác nhận mật khẩu</Label>
          <Input id="confirmPassword" name="confirmPassword" type={visible ? "text" : "password"} autoComplete="new-password" required disabled={busy} className="h-12" />
        </div>}
        <Button type="submit" size="lg" disabled={busy || loading} className="w-full">
          {busy ? "Đang xử lý…" : signup ? "Đăng ký" : "Đăng nhập"} <ArrowRight size={17} aria-hidden />
        </Button>
      </form>
      {!signup && googleEnabled && <Button size="lg" variant="outline" className="mt-3 w-full" onClick={() => void google()} disabled={busy || loading}>Tiếp tục với Google</Button>}
      <div className="mt-6 flex flex-wrap items-baseline gap-x-2 gap-y-1 border-t border-border pt-5 text-sm">
        <span className="text-muted-foreground">{signup ? "Đã có tài khoản?" : "Chưa có tài khoản?"}</span>
        <button type="button" className="min-h-8 font-semibold text-primary hover:underline" disabled={busy || loading} onClick={() => { setSignup(!signup); setError(""); setNotice(""); }}>
          {signup ? "Đăng nhập" : "Đăng ký"}
        </button>
      </div>
      <Link href="/privacy" className="mt-4 inline-block text-xs text-muted-foreground underline underline-offset-2">Chính sách quyền riêng tư</Link>
    </section>
  </main>;
}
