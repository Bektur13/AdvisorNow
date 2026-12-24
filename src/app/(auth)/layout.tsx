import { Suspense } from "react";
import { redirect } from "next/navigation";
import { CalendarClock, Globe2, MessageSquareText, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/logo";
import { getSession } from "@/lib/auth";

const REASONS = [
  {
    icon: CalendarClock,
    title: "No more waiting for an appointment",
    text: "Failed a class or got dropped over a payment? Get a new degree plan in seconds, not weeks.",
  },
  {
    icon: Globe2,
    title: "Built for international students",
    text: "Full-time rules, online class limits, I-20 and passport dates, CPT and OPT timing.",
  },
  {
    icon: MessageSquareText,
    title: "Ask anything about your college",
    text: "Answers come from your college's catalog and policies, with the source linked.",
  },
  {
    icon: ShieldCheck,
    title: "Your advisor stays in the loop",
    text: "AdvisorNow drafts the plan. Your advisor reviews and approves it in minutes.",
  },
];

/** Signed-in students skip the landing and sign-in pages. */
async function RedirectIfSignedIn() {
  if (await getSession()) redirect("/dashboard");
  return null;
}

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex flex-1 flex-col lg:flex-row">
      <section className="flex flex-1 flex-col justify-between gap-12 bg-muted/40 p-8 lg:p-14">
        <Logo />
        <div className="max-w-xl space-y-10">
          <div className="space-y-4">
            <h1 className="text-4xl font-semibold tracking-tight text-balance lg:text-5xl">
              Your academic advisor, available right now.
            </h1>
            <p className="text-lg text-muted-foreground text-pretty">
              Plan your degree, keep your visa status safe, and get answers about your
              college&apos;s policies, all in one place.
            </p>
          </div>
          <ul className="grid gap-6 sm:grid-cols-2">
            {REASONS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="space-y-2">
                <Icon className="size-5 text-primary" />
                <p className="font-medium">{title}</p>
                <p className="text-sm text-muted-foreground">{text}</p>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-muted-foreground">
          AdvisorNow gives guidance, not legal advice. Always confirm visa questions with your
          school&apos;s DSO.
        </p>
      </section>

      <section className="flex flex-1 items-center justify-center p-6 lg:p-14">{children}</section>
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
    </main>
  );
}
