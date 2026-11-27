import { ReactNode } from "react";
import { LearningProviders } from "@/components/learning-providers";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <LearningProviders><div className="min-h-screen flex items-center justify-center px-4 py-12">{children}</div></LearningProviders>;
}
