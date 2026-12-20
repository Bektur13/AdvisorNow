import { CalendarDays } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function CalendarPage() {
  return (
    <ComingSoon
      icon={CalendarDays}
      title="Academic Calendar"
      text="Registration, add/drop and withdrawal deadlines, finals, and your I-20, CPT and OPT dates, all in one calendar."
    />
  );
}
