import { ReactNode, Suspense } from "react";

import { PlanLessonStatus } from "@/components/plan-lesson-status";
import { AppNav } from "@/components/app-nav";
import { SelectedTextLookup } from "@/components/vocabulary/selected-text-lookup";
import { StudyProgressProvider } from "@/lib/progress";
import { LearningProviders } from "@/components/learning-providers";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <LearningProviders><a href="#app-study-content" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:m-3 focus:rounded-lg focus:bg-card focus:p-3">Tới nội dung học</a><div className="min-h-screen md:flex">
      <AppNav />
      <main id="app-study-content" tabIndex={-1} className="min-w-0 flex-1 px-4 pt-5 pb-24 md:px-8 md:py-8">
        <StudyProgressProvider><Suspense fallback={null}>{children}<PlanLessonStatus /></Suspense></StudyProgressProvider>
        <SelectedTextLookup />
      </main>
    </div></LearningProviders>
  );
}
