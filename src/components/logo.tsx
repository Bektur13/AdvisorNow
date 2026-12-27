import { GraduationCap } from "lucide-react";
import { cn } from "@/lib/utils";

/** `inverted` is for use on a BC blue background. */
export function Logo({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2 text-[1.0625rem] font-semibold tracking-tight", className)}>
      <span
        className={cn(
          "flex size-8 items-center justify-center rounded-lg",
          inverted ? "bg-primary-foreground text-primary" : "bg-primary text-primary-foreground",
        )}
      >
        <GraduationCap className="size-4.5" />
      </span>
      AdvisorNow
    </div>
  );
}
