import type { ReactNode } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils";

type AlertVariant = "info" | "success" | "warning" | "error";

const STYLES: Record<
  AlertVariant,
  { container: string; iconColor: string; Icon: typeof Info }
> = {
  info: {
    container: "border-blue-200 bg-blue-50/80 text-[#0F172A]",
    iconColor: "text-[#1D4ED8]",
    Icon: Info,
  },
  success: {
    container: "border-green-200 bg-green-50/80 text-[#14532D]",
    iconColor: "text-[#15803D]",
    Icon: CheckCircle2,
  },
  warning: {
    container: "border-amber-200 bg-amber-50/90 text-[#78350F]",
    iconColor: "text-[#B45309]",
    Icon: AlertTriangle,
  },
  error: {
    container: "border-red-200 bg-red-50/90 text-[#7F1D1D]",
    iconColor: "text-[#B91C1C]",
    Icon: AlertCircle,
  },
};

export function Alert({
  variant = "info",
  title,
  children,
  className,
}: {
  variant?: AlertVariant;
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const { container, iconColor, Icon } = STYLES[variant];
  return (
    <div
      role={variant === "error" || variant === "warning" ? "alert" : "status"}
      aria-live="polite"
      className={cn(
        "flex items-start gap-3 rounded-xl border px-4 py-3 text-sm",
        container,
        className
      )}
    >
      <Icon
        className={cn("mt-0.5 h-4 w-4 shrink-0", iconColor)}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1 space-y-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div>{children}</div>
      </div>
    </div>
  );
}
