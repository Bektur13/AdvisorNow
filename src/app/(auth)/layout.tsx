import { Suspense } from "react";
import { redirect } from "next/navigation";
import { CalendarClock, Globe2, MessageSquareText, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/logo";
import { getSession } from "@/lib/auth";
import { cn } from "@/lib/utils";

const REASONS = [
  {
    icon: CalendarClock,
    color: "text-cyan",
    title: "No more waiting for an appointment",
    text: "Failed a class or got dropped over a payment? Get a new degree plan in seconds, not weeks.",
  },
  {
    icon: Globe2,
    color: "text-gold",
    title: "Built for international students",
    text: "Full-time rules, online class limits, I-20 and passport dates, CPT and OPT timing.",
  },
  {
    icon: MessageSquareText,
    color: "text-green",
    title: "Ask anything about your college",
    text: "Answers come from your college's catalog and policies, with the source linked.",
  },
  {
    icon: ShieldCheck,
    color: "text-sky",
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
      <section className="relative flex flex-1 flex-col justify-between gap-12 overflow-hidden bg-night p-8 text-primary-foreground lg:p-14">
        <MetroLines />
        <Logo inverted className="relative" />
        <div className="relative max-w-xl space-y-10">
          <div className="space-y-4">
            <h1 className="text-4xl font-semibold tracking-tight text-balance lg:text-5xl">
              Your academic advisor, available right now.
            </h1>
            <p className="text-lg text-pretty text-primary-foreground/80">
              Plan your degree, keep your visa status safe, and get answers about your
              college&apos;s policies, all in one place.
            </p>
          </div>
          <ul className="grid gap-6 sm:grid-cols-2">
            {REASONS.map(({ icon: Icon, title, text, color }) => (
              <li key={title} className="space-y-2">
                <Icon className={cn("size-5", color)} />
                <p className="font-semibold">{title}</p>
                <p className="text-[0.9375rem] text-primary-foreground/75">{text}</p>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-primary-foreground/70">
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

/** Four BC-coloured metro lines meeting at an interchange, drawn in once. */
function MetroLines() {
  const lines = [
    { d: "M-20 60 H150 L210 120 H440", color: "var(--cyan)" },
    { d: "M-20 150 H130 L190 90 H440", color: "var(--gold)" },
    { d: "M250 -20 V40 L200 105 V200", color: "var(--green)" },
    { d: "M330 -20 V60 L270 120 H-20", color: "var(--sky)" },
  ];
  return (
    <svg aria-hidden className="pointer-events-none absolute top-0 right-0 h-48 w-[26rem] opacity-60" viewBox="0 0 420 190" fill="none">
      {lines.map((l, i) => (
        <path
          key={l.d}
          d={l.d}
          pathLength={1}
          stroke={l.color}
          strokeWidth={10}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="animate-path-draw"
          style={{ animationDelay: `${i * 140}ms` }}
        />
      ))}
      <circle cx="200" cy="105" r="18" fill="var(--night)" stroke="#fff" strokeWidth="7" className="animate-station-in" style={{ animationDelay: "700ms" }} />
    </svg>
  );
}
