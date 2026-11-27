import { ReactNode } from "react";
import { LearningProviders } from "@/components/learning-providers";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <LearningProviders><div className="flex min-h-dvh items-center justify-center px-3 py-4 sm:px-5">{children}</div></LearningProviders>;
}
