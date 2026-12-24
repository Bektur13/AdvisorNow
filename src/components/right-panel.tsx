"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bot, LogOut, SendHorizontal } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { authClient } from "@/lib/auth-client";
import { useStudent } from "@/components/student-context";
import { cn } from "@/lib/utils";

type Message = { role: "user" | "assistant"; text: string };

const SUGGESTIONS = [
  "I failed CS 212. What changes?",
  "Can I take 2 online classes this winter?",
  "When can I apply for CPT?",
  "I got dropped for an unpaid balance",
];

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

export function RightPanel() {
  const { profile, immigration } = useStudent();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    await authClient.signOut();
    router.push("/sign-in");
    router.refresh();
  }

  return (
    <aside className="flex h-full min-h-0 flex-col border-l bg-background">
      <div className="flex items-center gap-3 border-b p-4">
        <Avatar className="size-10">
          <AvatarFallback>{initials(profile.name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{profile.name}</p>
          <p className="truncate text-xs text-muted-foreground">{profile.email}</p>
          <div className="mt-1.5 flex flex-wrap gap-1">
            <Badge variant="secondary">
              {profile.studentType === "current" ? "Current student" : "Upcoming student"}
            </Badge>
            {immigration && <Badge variant="outline">{immigration.visa}</Badge>}
          </div>
        </div>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" onClick={signOut} disabled={signingOut} aria-label="Sign out">
              <LogOut />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Sign out</TooltipContent>
        </Tooltip>
      </div>

      <AdvisorChat firstName={profile.name.split(" ")[0] ?? ""} />
    </aside>
  );
}

function AdvisorChat({ firstName }: { firstName: string }) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      text: `Hi ${firstName}! I'm your AI advisor. Ask me about your degree plan, deadlines, or college and visa policies.`,
    },
  ]);
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    // Placeholder reply until the Claude API is connected.
    setMessages((m) => [
      ...m,
      { role: "user", text: trimmed },
      {
        role: "assistant",
        text: "I'm not connected to the AI yet. Soon I'll answer this using your plan and your college's policies, with sources.",
      },
    ]);
    setInput("");
  }

  return (
    <section className="flex min-h-0 flex-1 flex-col" aria-label="AI Advisor">
      <div className="flex items-center gap-2 px-4 pt-4 pb-2">
        <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Bot className="size-4" />
        </span>
        <div>
          <p className="text-sm font-medium leading-tight">AI Advisor</p>
          <p className="text-xs text-muted-foreground">Answers cite your college&apos;s policies</p>
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-2" aria-live="polite">
        {messages.map((m, i) => (
          <div
            key={i}
            className={cn(
              "max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap",
              m.role === "user"
                ? "ml-auto rounded-br-sm bg-primary text-primary-foreground"
                : "rounded-bl-sm bg-muted",
            )}
          >
            {m.text}
          </div>
        ))}
        {messages.length === 1 && (
          <div className="flex flex-col items-start gap-2 pt-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => send(s)}
                className="rounded-full border px-3 py-1.5 text-left text-xs transition-colors hover:bg-muted"
              >
                {s}
              </button>
            ))}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form
        className="border-t p-3"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <div className="flex items-end gap-2 rounded-xl border bg-background p-2 focus-within:ring-2 focus-within:ring-ring/40">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            placeholder="Ask your advisor…"
            rows={1}
            className="max-h-32 min-h-9 resize-none border-0 p-1 shadow-none focus-visible:ring-0"
            aria-label="Message"
          />
          <Button type="submit" size="icon" disabled={!input.trim()} aria-label="Send">
            <SendHorizontal />
          </Button>
        </div>
      </form>
    </section>
  );
}
