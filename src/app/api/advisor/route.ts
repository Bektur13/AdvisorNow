import Anthropic from "@anthropic-ai/sdk";
import { buildAdvisorContext } from "@/lib/advisor/context";
import { refundMessage, takeMessage } from "@/lib/advisor/usage";
import { errorText, logText, logUsage, MODEL } from "@/lib/claude";
import { getCurrentStudent } from "@/lib/current-student";

const WHO = "The AI advisor";
const MAX_MESSAGE_CHARS = 2000;
/** Only the most recent turns are sent, which keeps each question cheap. */
const MAX_HISTORY = 12;

type ChatMessage = { role: "user" | "assistant"; content: string };

function parseMessages(body: unknown): ChatMessage[] | null {
  const list = (body as { messages?: unknown })?.messages;
  if (!Array.isArray(list) || list.length === 0) return null;
  const messages: ChatMessage[] = [];
  for (const m of list.slice(-MAX_HISTORY)) {
    const role = (m as ChatMessage)?.role;
    const content = (m as ChatMessage)?.content;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") return null;
    if (!content.trim() || content.length > MAX_MESSAGE_CHARS * 2) return null;
    messages.push({ role, content });
  }
  // The conversation must start and end with the student.
  while (messages[0]?.role === "assistant") messages.shift();
  const last = messages.at(-1);
  if (!last || last.role !== "user" || last.content.length > MAX_MESSAGE_CHARS) return null;
  return messages;
}

function textError(status: number, message: string) {
  return new Response(message, { status, headers: { "content-type": "text/plain; charset=utf-8" } });
}

export async function POST(request: Request) {
  const current = await getCurrentStudent();
  if (!current) return textError(401, "Please sign in to use the AI advisor.");

  const messages = parseMessages(await request.json().catch(() => null));
  if (!messages) return textError(400, `That message couldn't be sent. Messages must be under ${MAX_MESSAGE_CHARS} characters.`);

  const refused = await takeMessage(current.userId);
  if (refused) return textError(429, refused);

  const { collegeBlock, studentBlock } = buildAdvisorContext(current.student, new Date());

  // Credentials come from ANTHROPIC_API_KEY in .env.local or, on a developer's
  // machine, the `ant auth login` sign-in. They never reach the browser.
  let client: Anthropic;
  try {
    client = new Anthropic();
  } catch (err) {
    await refundMessage(current.userId);
    console.error("AI advisor has no Claude credentials:", err);
    return textError(503, "The AI advisor isn't set up yet: run `ant auth login` or add ANTHROPIC_API_KEY to .env.local, then restart the server.");
  }
  const stream = client.beta.messages.stream({
    model: MODEL,
    max_tokens: 8000,
    // Low effort keeps answers fast and cheap; this is Q&A, not deep research.
    output_config: { effort: "low" },
    // If a safety check declines the request, the API retries it on a fallback model.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    // The college block is identical for every student, so it's cached; the
    // top-level marker also caches this student's conversation between turns.
    cache_control: { type: "ephemeral" },
    system: [
      { type: "text", text: collegeBlock, cache_control: { type: "ephemeral" } },
      { type: "text", text: studentBlock },
    ],
    messages,
  });

  // Wait for the first event so a failed request (bad key, no credits) returns a
  // proper error status instead of a 200 with an error message in it.
  const events = stream[Symbol.asyncIterator]();
  let first: IteratorResult<Anthropic.Beta.BetaRawMessageStreamEvent>;
  try {
    first = await events.next();
  } catch (err) {
    await refundMessage(current.userId);
    console.error("AI advisor error:", logText(err));
    return textError(502, errorText(err, WHO));
  }

  const encoder = new TextEncoder();
  let sentText = false;
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for (let next = first; !next.done; next = await events.next()) {
          const event = next.value;
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            sentText = true;
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal") {
          controller.enqueue(encoder.encode(sentText ? "\n\n(The answer was stopped.)" : "I can't help with that one. Try asking about your plan, deadlines or visa rules."));
        } else if (final.stop_reason === "max_tokens") {
          controller.enqueue(encoder.encode("\n\n(The answer was cut off. Ask me to continue.)"));
        }
        logUsage("AI advisor", MODEL, final.usage);
      } catch (err) {
        console.error("AI advisor error:", logText(err));
        controller.enqueue(encoder.encode(sentText ? "\n\n(Connection lost. Please ask again.)" : errorText(err, WHO)));
      } finally {
        controller.close();
      }
    },
    cancel() {
      stream.abort();
    },
  });

  return new Response(body, {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });
}
