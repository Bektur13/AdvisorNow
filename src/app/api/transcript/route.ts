import { getCurrentStudent } from "@/lib/current-student";
import { parseRecord } from "@/lib/transcript/check";
import { saveTranscript, type TranscriptSource } from "@/lib/transcript/store";

// Saves the courses a student confirmed on the review screen.

const SOURCES: TranscriptSource[] = ["upload", "sample", "none"];

export async function POST(request: Request) {
  const current = await getCurrentStudent();
  if (!current) return new Response("Please sign in first.", { status: 401 });

  const body = (await request.json().catch(() => null)) as { terms?: unknown; source?: unknown } | null;
  const source = SOURCES.find((s) => s === body?.source);
  if (!source) return new Response("The transcript couldn't be saved.", { status: 400 });

  const parsed = parseRecord(current.student.college, body?.terms);
  if ("error" in parsed) return new Response(parsed.error, { status: 400 });
  if (source !== "none" && parsed.terms.length === 0) return new Response("Add at least one course.", { status: 400 });

  await saveTranscript(current.userId, parsed.terms, source);
  return Response.json({ ok: true });
}
