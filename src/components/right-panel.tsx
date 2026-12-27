"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import Markdown, { type Components } from "react-markdown";
import { useRouter } from "next/navigation";
import { Bot, LogOut, SendHorizontal } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { authClient } from "@/lib/auth-client";
import { useStudent } from "@/components/student-context";
import { onAskAdvisor } from "@/lib/ask-advisor";
import { cn } from "@/lib/utils";

type Message = { role: "user" | "assistant"; text: string; error?: boolean };

const SUGGESTIONS = [
  "I failed CS 212. What changes?",
  "Can I take 2 online classes this winter?",
  "When can I apply for CPT?",
  "I got dropped for an unpaid balance",
];

const MAX_CHARS = 2000;

// Compact Markdown styles for chat bubbles. `node` is dropped so it isn't passed to the DOM.
/* eslint-disable @typescript-eslint/no-unused-vars */
const MARKDOWN: Components = {
  p: ({ node: _node, ...props }) => <p className="my-1.5 first:mt-0 last:mb-0" {...props} />,
  ul: ({ node: _node, ...props }) => <ul className="my-1.5 list-disc space-y-0.5 pl-4" {...props} />,
  ol: ({ node: _node, ...props }) => <ol className="my-1.5 list-decimal space-y-0.5 pl-4" {...props} />,
  a: ({ node: _node, ...props }) => (
    <a className="font-medium underline underline-offset-2" target="_blank" rel="noreferrer" {...props} />
  ),
  h1: ({ node: _node, ...props }) => <p className="mt-2 mb-1 font-semibold" {...props} />,
  h2: ({ node: _node, ...props }) => <p className="mt-2 mb-1 font-semibold" {...props} />,
  h3: ({ node: _node, ...props }) => <p className="mt-2 mb-1 font-semibold" {...props} />,
  code: ({ node: _node, ...props }) => <code className="rounded bg-background/60 px-1 text-[0.85em]" {...props} />,
};
/* eslint-enable @typescript-eslint/no-unused-vars */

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
    <aside className="flex h-full min-h-0 flex-col border-l bg-panel">
      <div className="flex items-center gap-3 border-b p-4">
        <Avatar className="size-10">
          <AvatarFallback className="bg-primary text-sm font-semibold text-primary-foreground">{initials(profile.name)}</AvatarFallback>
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

/** Suggestion chips take the map's line colours in turn. */
const CHIP_LINES = ["dashboard", "calendar", "plan", "policies"] as const;

function AdvisorChat({ firstName }: { firstName: string }) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      text: `Hi ${firstName}! I'm your AI advisor. Ask me about your degree plan, deadlines, or college and visa policies.`,
    },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  // Questions sent from other pages, such as "Ask the advisor" on Policies.
  const onAsk = useEffectEvent((question: string) => void send(question));
  useEffect(() => onAskAdvisor(onAsk), []);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    if (trimmed.length > MAX_CHARS) return;
    // The greeting and failed replies aren't sent; the server adds the student's record itself.
    const history = [...messages.slice(1).filter((m) => !m.error), { role: "user" as const, text: trimmed }];
    setMessages((m) => [...m, { role: "user", text: trimmed }, { role: "assistant", text: "" }]);
    setInput("");
    setBusy(true);

    const update = (fn: (last: Message) => Message) =>
      setMessages((m) => [...m.slice(0, -1), fn(m[m.length - 1]!)]);

    try {
      const res = await fetch("/api/advisor", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: history.map((m) => ({ role: m.role, content: m.text })) }),
      });
      if (!res.ok || !res.body) {
        const reason = await res.text().catch(() => "");
        update(() => ({ role: "assistant", text: reason || "Something went wrong. Please try again.", error: true }));
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        update((last) => ({ ...last, text: last.text + chunk }));
      }
    } catch {
      update(() => ({ role: "assistant", text: "Couldn't reach the AI advisor. Check your connection and try again.", error: true }));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="flex min-h-0 flex-1 flex-col" aria-label="AI Advisor">
      <div className="flex items-center gap-2 px-4 pt-4 pb-2">
        <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Bot className="size-4" />
        </span>
        <div>
          <p className="text-[0.9375rem] font-semibold leading-tight">AI Advisor</p>
          <p className="text-xs text-muted-foreground">Only answers about your studies and college</p>
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-2" aria-live="polite">
        {messages.map((m, i) => (
          <div
            key={i}
            className={cn(
              "animate-rise-in max-w-[90%] rounded-2xl px-3.5 py-2 text-[0.9375rem] leading-relaxed [overflow-wrap:anywhere]",
              m.role === "user"
                ? "ml-auto rounded-br-sm bg-primary text-primary-foreground whitespace-pre-wrap"
                : m.error
                  ? "rounded-bl-sm border border-bad/25 bg-bad-soft text-bad"
                  : "rounded-bl-sm border bg-background",
            )}
          >
            {m.role === "user" ? (
              m.text
            ) : m.text ? (
              <Markdown components={MARKDOWN}>{m.text}</Markdown>
            ) : (
              <span className="inline-flex gap-1 py-1" aria-label="Advisor is typing">
                <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground/70" />
                <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground/70 [animation-delay:150ms]" />
                <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground/70 [animation-delay:300ms]" />
              </span>
            )}
          </div>
        ))}
        {messages.length === 1 && (
          <div className="flex flex-col items-start gap-2 pt-2">
            {SUGGESTIONS.map((s, i) => (
              <button
                key={s}
                type="button"
                onClick={() => send(s)}
                data-line={CHIP_LINES[i % CHIP_LINES.length]}
                className="animate-rise-in rounded-full bg-line-soft px-3 py-1.5 text-left text-sm font-medium text-line-ink transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-px hover:shadow-[0_3px_10px_-4px_var(--line)]"
                style={{ animationDelay: `${i * 60}ms` }}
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
        <div className="flex items-end gap-2 rounded-lg border bg-background p-2 transition-shadow focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            placeholder="Ask about your plan, deadlines or visa rules…"
            maxLength={MAX_CHARS}
            rows={1}
            className="max-h-32 min-h-9 resize-none border-0 p-1 shadow-none focus-visible:ring-0"
            aria-label="Message"
          />
          <Button
            type="submit"
            size="icon"
            disabled={busy || !input.trim() || input.length > MAX_CHARS}
            aria-label="Send"
          >
            <SendHorizontal />
          </Button>
        </div>
      </form>
    </section>
  );
}
