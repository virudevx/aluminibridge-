import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type BadgeTone =
  | "neutral"
  | "navy"
  | "blue"
  | "teal"
  | "success"
  | "warning"
  | "error";

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "bg-slate-100 text-slate-800 border-slate-200",
  navy: "bg-[#0F172A] text-white border-[#0F172A]",
  blue: "bg-blue-50 text-[#1D4ED8] border-blue-200",
  teal: "bg-teal-50 text-[#0F766E] border-teal-200",
  success: "bg-green-50 text-[#15803D] border-green-200",
  warning: "bg-amber-50 text-[#92400E] border-amber-200",
  error: "bg-red-50 text-[#B91C1C] border-red-200",
};

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        TONE_CLASSES[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
