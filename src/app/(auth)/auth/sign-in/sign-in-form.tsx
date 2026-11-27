"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Compass, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth/context";
import { safeReturnPath } from "@/lib/auth/redirect";

function authMessage(error: unknown) {
  const code = (error as { code?: string } | null)?.code;
  if (code === "invalid_credentials") return "Email hoặc mật khẩu chưa đúng.";
  if (code === "email_not_confirmed") return "Hãy mở email xác nhận tài khoản trước khi đăng nhập.";
  if (code === "over_email_send_rate_limit") return "Dịch vụ gửi thư đang giới hạn lượt xác nhận. Hãy thử lại sau hoặc dùng Google.";
  if (code === "over_request_rate_limit") return "Bạn đã thử nhiều lần. Vui lòng đợi một lúc rồi thử lại.";
  if (code === "email_address_not_authorized") return "Dịch vụ email của dự án hiện chưa thể gửi thư đến địa chỉ này.";
  if (code === "weak_password") return "Mật khẩu chưa đáp ứng yêu cầu bảo mật.";
  if (code === "user_already_exists") return "Email này đã có tài khoản. Hãy đăng nhập hoặc đặt lại mật khẩu.";
  return "Chưa thể hoàn tất. Kiểm tra kết nối và thử lại.";
}

const googleErrors: Record<string, string> = {
  google_cancelled: "Bạn đã hủy đăng nhập Google. Bạn có thể thử lại.",
  google_failed: "Phiên đăng nhập Google không hoàn tất. Vui lòng thử lại.",
  google_profile: "Chưa thể tạo hồ sơ học tập. Vui lòng đăng nhập lại.",
};

export function SignInForm({ googleEnabled }: { googleEnabled: boolean }) {
  const params = useSearchParams();
  const destination = safeReturnPath(params.get("callbackUrl"));
  const { signIn, signUp, signInWithGoogle, loading } = useAuth();
  const [signup, setSignup] = useState(params.get("mode") === "signup");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(params.get("error") === "confirmation"
    ? "Liên kết xác nhận đã hết hạn hoặc không thuộc trình duyệt đã yêu cầu." : "");
  const [notice, setNotice] = useState("");
  const callbackError = params.get("error");

  useEffect(() => {
    const message = callbackError && Object.hasOwn(googleErrors, callbackError) && googleErrors[callbackError];
    if (message) toast.error(message, { id: "google-sign-in" });
  }, [callbackError]);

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
    if (!navigator.onLine) {
      toast.error("Bạn đang ngoại tuyến. Kết nối mạng rồi thử đăng nhập Google.");
      return;
    }
    if (!googleEnabled) {
      toast.error("Đăng nhập Google hiện chưa khả dụng. Bạn có thể tiếp tục bằng email.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { error } = await signInWithGoogle(destination);
      if (error) throw error;
    } catch {
      toast.error("Chưa thể mở đăng nhập Google. Kiểm tra kết nối rồi thử lại.");
      setBusy(false);
    }
  }

  return <main className="w-full max-w-[27rem] rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
      <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
        <Compass size={20} aria-hidden />
        Chinese Compass
      </Link>
      <h1 className="mt-2 text-2xl font-bold tracking-tight">{signup ? "Tạo tài khoản" : "Đăng nhập"}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {signup ? "Đã có tài khoản?" : "Chưa có tài khoản?"}{" "}
        <button type="button" className="min-h-8 font-semibold text-primary hover:underline" disabled={busy || loading} onClick={() => { setSignup(!signup); setVisible(false); setError(""); setNotice(""); }}>
          {signup ? "Đăng nhập" : "Đăng ký"}
        </button>
      </p>
      <Button type="button" size="lg" variant="outline" className="mt-2 w-full" onClick={() => void google()} disabled={busy || loading}>
        <svg viewBox="0 0 48 48" className="size-5" aria-hidden="true">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.23 5.48-4.74 7.18l7.73 6C44.44 38.03 46.98 31.88 46.98 24.55Z" />
          <path fill="#FBBC05" d="M10.53 28.59A14.36 14.36 0 0 1 9.75 24c0-1.6.27-3.14.77-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.88.93 7.54 2.56 10.78l7.97-6.19Z" />
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.92-5.8l-7.73-6C30.05 37.65 27.27 38.5 24 38.5c-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.5 42.62 14.62 48 24 48Z" />
        </svg>
        Đăng nhập với Google
      </Button>
      <div className="my-2 flex items-center gap-2 text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">Hoặc dùng email</div>
      <form onSubmit={submit} className="space-y-2">
        {error && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-sm text-amber-950">{error}</p>}
        {notice && <p role="status" className="rounded-lg bg-muted p-2 text-sm">{notice}</p>}
        <div className="space-y-1">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" autoComplete="email" required disabled={busy} className="h-11" />
        </div>
        <div className="space-y-1">
          <div className="flex flex-wrap justify-between gap-2">
            <Label htmlFor="password">Mật khẩu</Label>
            {!signup && <Link href="/auth/forgot-password" className="text-sm font-medium text-primary hover:underline">Quên mật khẩu?</Link>}
          </div>
          <div className="relative">
            <Input id="password" name="password" type={visible ? "text" : "password"} autoComplete={signup ? "new-password" : "current-password"} minLength={signup ? 8 : undefined} required disabled={busy} className="h-11 pr-12" />
            <button type="button" aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"} onClick={() => setVisible(!visible)} className="absolute inset-y-0 right-0 grid w-12 place-items-center text-muted-foreground">
              {visible ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>
        {signup && <div className="space-y-1">
          <Label htmlFor="confirmPassword">Xác nhận mật khẩu</Label>
          <Input id="confirmPassword" name="confirmPassword" type={visible ? "text" : "password"} autoComplete="new-password" required disabled={busy} className="h-11" />
        </div>}
        <Button type="submit" size="lg" disabled={busy || loading} className="w-full">
          {busy ? "Đang xử lý…" : signup ? "Đăng ký" : "Đăng nhập"} <ArrowRight size={17} aria-hidden />
        </Button>
      </form>
      <Link href="/privacy" className="mt-2 inline-block text-xs text-muted-foreground underline underline-offset-2">Chính sách quyền riêng tư</Link>
  </main>;
}
