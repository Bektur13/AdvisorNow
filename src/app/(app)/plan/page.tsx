import { Route } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function PlanPage() {
  return (
    <ComingSoon
      icon={Route}
      title="My Plan"
      text="Your degree plan, one column per semester. Drag courses around, or ask the AI Advisor to replan when something changes."
    />
  );
}
