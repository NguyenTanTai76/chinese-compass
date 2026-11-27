import { Be_Vietnam_Pro, Noto_Sans_SC } from "next/font/google";
import { AuthProvider } from "@/lib/auth/context";
import { Toaster } from "@/components/ui/sonner";
import { PwaRegister } from "@/components/pwa-register";
import { OfflineIndicator } from "@/components/offline-indicator";
import { ClientObservability } from "@/components/client-observability";
import { ThemeProvider } from "next-themes";

const vietnamese = Be_Vietnam_Pro({
  variable: "--font-be-vietnam", subsets: ["latin", "vietnamese"], weight: ["400", "500", "600", "700"],
});
const chinese = Noto_Sans_SC({
  variable: "--font-noto-sc", subsets: ["latin"], weight: ["400", "700"], preload: false,
});

export function LearningProviders({ children }: { children: React.ReactNode }) {
  return <div className={`${vietnamese.variable} ${chinese.variable} min-h-screen font-sans`}>
    <ThemeProvider attribute="class" defaultTheme="light" disableTransitionOnChange>
      <AuthProvider>{children}<Toaster position="top-center" richColors /><OfflineIndicator /><PwaRegister /><ClientObservability /></AuthProvider>
    </ThemeProvider>
  </div>;
}
