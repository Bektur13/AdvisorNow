"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { PlanEvent } from "@/lib/plan/types";

/** Starts a plan generation and follows its progress. */
export function usePlanGenerator() {
  const router = useRouter();
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function generate(request: string) {
    setError(null);
    setProgress("Starting…");
    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ request: request.trim() || null }),
      });
      if (!res.ok || !res.body) {
        setError((await res.text()) || "Couldn't make a plan. Please try again.");
        return false;
      }
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines.filter(Boolean)) {
          const event = JSON.parse(line) as PlanEvent;
          if (event.type === "progress") setProgress(event.message);
          else if (event.type === "error") {
            setError(event.message);
            return false;
          } else {
            // Reload the student so every page and the AI chat see the new plan.
            router.refresh();
            return true;
          }
        }
      }
      setError("The connection was lost. Your plan may still be saved: reload the page in a minute.");
      return false;
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
      return false;
    } finally {
      setProgress(null);
    }
  }

  return { progress, error, generating: progress !== null, generate };
}

export type PlanGenerator = ReturnType<typeof usePlanGenerator>;
