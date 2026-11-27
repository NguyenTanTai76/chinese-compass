import type { Metadata, Viewport } from "next";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

const origin = siteUrl();
export const metadata: Metadata = {
  metadataBase: origin ? new URL(origin) : undefined,
  title: { default: "Chinese Compass – Học tiếng Trung cho người Việt", template: "%s | Chinese Compass" },
  description: "Học tiếng Trung theo lộ trình HSK với luyện nói, thẻ từ, nghe chép và đọc hiểu.",
  applicationName: "Chinese Compass",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/icon-192.png" },
  appleWebApp: { capable: true, title: "Chinese Compass", statusBarStyle: "default" },
};
export const viewport: Viewport = { themeColor: "#173f36", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="vi" suppressHydrationWarning className="h-full antialiased"><body className="min-h-full">{children}</body></html>;
}
