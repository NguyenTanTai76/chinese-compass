"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Mail, Lock, Eye, EyeOff, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/lib/auth/context";
import { safeReturnPath } from "@/lib/auth/redirect";
import { toast } from "sonner";

export function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = safeReturnPath(searchParams?.get("callbackUrl") ?? null);
  const { signIn, signUp, signInWithOAuth, loading: authLoading } = useAuth();

  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      if (isSignUp) {
        if (password !== confirmPassword) {
          toast.error("Mật khẩu xác nhận không khớp");
          return;
        }
        const { error, signedIn } = await signUp(email, password);
        if (error) {
          toast.error(error.message);
          return;
        }
        if (signedIn) {
          router.replace(callbackUrl);
          router.refresh();
        } else {
          toast.success("Đăng ký thành công! Vui lòng kiểm tra email để xác thực.");
        }
      } else {
        const { error } = await signIn(email, password);
        if (error) {
          toast.error(error.message);
          return;
        }
        toast.success("Đăng nhập thành công!");
        router.replace(callbackUrl);
        router.refresh();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setSubmitting(true);
    try {
      const { error } = await signInWithOAuth("google");
      if (error) toast.error(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-primary">
            Chinese Compass
          </CardTitle>
          <CardDescription>
            {isSignUp ? "Tạo tài khoản mới để bắt đầu học" : "Đăng nhập để tiếp tục học"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {searchParams?.get("error") === "confirmation" && (
            <p role="alert" className="mb-4 text-sm text-destructive">
              Không thể xác nhận email. Hãy mở liên kết mới nhất trong trình duyệt đã đăng ký.
            </p>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10"
                  required
                  autoComplete="email"
                  disabled={submitting || authLoading}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Mật khẩu</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Mật khẩu"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-10"
                  required
                  autoComplete={isSignUp ? "new-password" : "current-password"}
                  disabled={submitting || authLoading}
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {isSignUp && (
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
                    autoComplete="new-password"
                    disabled={submitting || authLoading}
                  />
                </div>
              </div>
            )}

            <Button type="submit" className="w-full" disabled={submitting || authLoading}>
              {submitting || authLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {isSignUp ? "Đang đăng ký..." : "Đang đăng nhập..."}
                </>
              ) : isSignUp ? (
                "Đăng ký"
              ) : (
                "Đăng nhập"
              )}
            </Button>
            
            {!isSignUp && (
              <Link 
                href="/auth/forgot-password" 
                className="text-center text-sm text-primary hover:underline block"
              >
                Quên mật khẩu?
              </Link>
            )}
          </form>

          {!isSignUp && (
            <div className="mt-4 space-y-3">
              <Separator>Hoặc tiếp tục với</Separator>
              <Button
                variant="outline"
                className="w-full flex items-center justify-center gap-2"
                onClick={handleGoogleSignIn}
                disabled={submitting || authLoading}
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24">
                  <path
                    fill="currentColor"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="currentColor"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>Google</span>
              </Button>
            </div>
          )}
        </CardContent>
        <CardFooter className="flex flex-col space-y-3">
          <Separator>Hoặc</Separator>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => setIsSignUp(!isSignUp)}
            disabled={submitting || authLoading}
          >
            {isSignUp ? "Đã có tài khoản? Đăng nhập" : "Chưa có tài khoản? Đăng ký"}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Bằng cách tiếp tục, bạn đồng ý với{' '}
            <Link href="/terms" className="underline">Điều khoản</Link>{' '}
            và{' '}
            <Link href="/privacy" className="underline">Chính sách bảo mật</Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}
