"use client";

import { useEffect } from "react";
import { reportClientError } from "@/components/client-observability";
import { Button } from "@/components/ui/button";

export default function StudyError({ reset }: { reset: () => void }) {
  useEffect(() => reportClientError("react-boundary"), []);
  return <section className="space-y-3 rounded-xl border bg-card p-5" role="alert">
    <h1 className="font-semibold">Chưa mở được bài này</h1>
    <Button onClick={reset}>Thử lại</Button>
  </section>;
}
