import { ReactNode, Suspense } from "react";

import { PlanLessonStatus } from "@/components/plan-lesson-status";
import { AppNav } from "@/components/app-nav";
import { SelectedTextLookup } from "@/components/vocabulary/selected-text-lookup";
import { StudyProgressProvider } from "@/lib/progress";
import { LearningProviders } from "@/components/learning-providers";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <LearningProviders><div className="min-h-screen md:flex">
      <AppNav />
      <main id="app-study-content" className="min-w-0 flex-1 px-4 py-6 md:px-6">
        <StudyProgressProvider><Suspense fallback={null}>{children}<PlanLessonStatus /></Suspense></StudyProgressProvider>
        <SelectedTextLookup />
      </main>
    </div></LearningProviders>
  );
}
