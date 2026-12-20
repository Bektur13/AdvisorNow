import { CircleAlert, CircleCheck, CircleX } from "lucide-react";
import type { SemesterStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export const STATUS_STYLES: Record<SemesterStatus, { label: string; className: string; dot: string; icon: typeof CircleCheck }> = {
  perfect: {
    label: "Perfect",
    className: "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-400",
    dot: "bg-emerald-500",
    icon: CircleCheck,
  },
  warning: {
    label: "Warning",
    className: "bg-amber-50 text-amber-800 ring-amber-600/25 dark:bg-amber-500/10 dark:text-amber-400",
    dot: "bg-amber-500",
    icon: CircleAlert,
  },
  bad: {
    label: "Bad",
    className: "bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-500/10 dark:text-red-400",
    dot: "bg-red-500",
    icon: CircleX,
  },
};

export function StatusBadge({ status, className }: { status: SemesterStatus; className?: string }) {
  const { label, className: styles, icon: Icon } = STATUS_STYLES[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        styles,
        className,
      )}
    >
      <Icon className="size-3.5" />
      {label}
    </span>
  );
}
