import Anthropic from "@anthropic-ai/sdk";
import { errorText, logText } from "@/lib/claude";
import { getCurrentStudent } from "@/lib/current-student";
import { generatePlan, PlanGenerationError } from "@/lib/plan/generate";
import { refundPlanQuota, savePlan, takePlanQuota } from "@/lib/plan/store";
import type { PlanEvent } from "@/lib/plan/types";

// Drafting, checking and fixing a plan can take a minute or two.
export const maxDuration = 300;

const WHO = "The plan generator";
const MAX_REQUEST_CHARS = 500;

function textError(status: number, message: string) {
  return new Response(message, { status, headers: { "content-type": "text/plain; charset=utf-8" } });
}

export async function POST(request: Request) {
  const current = await getCurrentStudent();
  if (!current) return textError(401, "Please sign in to make a plan.");

  if (!current.student.transcript) return textError(400, "Add your courses first: upload your transcript on the My Plan page.");

  const body = (await request.json().catch(() => null)) as { request?: unknown } | null;
  const raw = body?.request;
  if (raw !== undefined && raw !== null && typeof raw !== "string") return textError(400, "That request couldn't be read.");
  const wish = typeof raw === "string" && raw.trim() ? raw.trim() : null;
  if (wish && wish.length > MAX_REQUEST_CHARS) {
    return textError(400, `Keep your request under ${MAX_REQUEST_CHARS} characters.`);
  }

  const refused = await takePlanQuota(current.userId);
  if (refused) return textError(429, refused);

  let client: Anthropic;
  try {
    client = new Anthropic();
  } catch (err) {
    await refundPlanQuota(current.userId);
    console.error("Plan generator has no Claude credentials:", err);
    return textError(503, "The plan generator isn't set up yet: run `ant auth login` or add ANTHROPIC_API_KEY to .env.local, then restart the server.");
  }

  const encoder = new TextEncoder();
  // If the student leaves the page, generation keeps going and the plan is
  // still saved: it's there when they come back, and the credits aren't wasted.
  let open = true;
  const body$ = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: PlanEvent) => {
        if (open) controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };
      try {
        const { plan, issues } = await generatePlan(client, current.student, wish, (message) =>
          send({ type: "progress", message }),
        );
        const saved = await savePlan(current.userId, plan, issues, wish);
        send({ type: "done", plan: saved });
      } catch (err) {
        await refundPlanQuota(current.userId);
        console.error("Plan generator error:", logText(err));
        send({ type: "error", message: err instanceof PlanGenerationError ? err.message : errorText(err, WHO) });
      } finally {
        if (open) controller.close();
      }
    },
    cancel() {
      open = false;
    },
  });

  return new Response(body$, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" },
  });
}
