import { BookMarked } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function PoliciesPage() {
  return (
    <ComingSoon
      icon={BookMarked}
      title="Policies"
      text="Search your college's academic and international student policies. Every answer links to its source."
    />
  );
}
