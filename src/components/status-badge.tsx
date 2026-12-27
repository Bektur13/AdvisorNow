import { CircleAlert, CircleCheck, CircleX } from "lucide-react";
import type { TermStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export const STATUS_STYLES: Record<TermStatus, { label: string; className: string; dot: string; icon: typeof CircleCheck }> = {
  perfect: {
    label: "Perfect",
    className: "bg-good-soft text-good ring-good/15",
    dot: "bg-good",
    icon: CircleCheck,
  },
  warning: {
    label: "Warning",
    className: "bg-warning-soft text-warning ring-warning-mark/25",
    dot: "bg-warning-mark",
    icon: CircleAlert,
  },
  bad: {
    label: "Bad",
    className: "bg-bad-soft text-bad ring-bad/15",
    dot: "bg-bad",
    icon: CircleX,
  },
};

export function StatusBadge({ status, className }: { status: TermStatus; className?: string }) {
  const { label, className: styles, icon: Icon } = STATUS_STYLES[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset",
        styles,
        className,
      )}
    >
      <Icon className="size-3.5" />
      {label}
    </span>
  );
}
