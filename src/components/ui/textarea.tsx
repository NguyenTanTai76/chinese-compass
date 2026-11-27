import { forwardRef, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...props }, ref) {
    return <textarea ref={ref} className={cn("min-h-20 w-full rounded-md border bg-background p-2 text-sm focus-visible:outline-2 focus-visible:outline-primary", className)} {...props} />;
  },
);
