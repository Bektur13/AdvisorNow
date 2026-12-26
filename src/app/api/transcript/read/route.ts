import Anthropic from "@anthropic-ai/sdk";
import { errorText, logText } from "@/lib/claude";
import { getCurrentStudent } from "@/lib/current-student";
import { refundDailyQuota, takeDailyQuota } from "@/lib/quota";
import { checkRecord, toRecord } from "@/lib/transcript/check";
import { readTranscript, TRANSCRIPT_TYPES, TranscriptReadError, type TranscriptType } from "@/lib/transcript/extract";
import { TRANSCRIPT_LIMIT_PER_STUDENT, TRANSCRIPT_LIMIT_TOTAL } from "@/lib/transcript/store";

// Reads an uploaded transcript and returns its courses for the student to
// review. Nothing is saved here, and the file is never stored.

export const maxDuration = 120;

const MAX_BYTES = 10 * 1024 * 1024;
const WHO = "The transcript reader";

function textError(status: number, message: string) {
  return new Response(message, { status, headers: { "content-type": "text/plain; charset=utf-8" } });
}

export async function POST(request: Request) {
  const current = await getCurrentStudent();
  if (!current) return textError(401, "Please sign in to upload a transcript.");

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return textError(400, "Choose a file to upload.");
  if (!(file.type in TRANSCRIPT_TYPES)) return textError(400, "Upload a PDF, PNG, JPG or WebP file.");
  if (file.size > MAX_BYTES) return textError(400, "That file is over 10 MB.");

  const hit = await takeDailyQuota("transcript_usage", current.userId, {
    perStudent: TRANSCRIPT_LIMIT_PER_STUDENT,
    total: TRANSCRIPT_LIMIT_TOTAL,
  });
  if (hit) return textError(429, hit === "total" ? "Transcript reading has reached today's limit. Please try again tomorrow." : `You've uploaded ${TRANSCRIPT_LIMIT_PER_STUDENT} transcripts today. Try again tomorrow.`);

  try {
    const client = new Anthropic();
    const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    const { college } = current.student;
    const extraction = await readTranscript(client, college, { type: file.type as TranscriptType, base64 });
    if (!extraction.isTranscript) {
      return textError(422, "This doesn't look like a transcript. Upload your unofficial transcript from ctcLink.");
    }
    const terms = toRecord(college, extraction);
    const issues = checkRecord(college, terms, extraction.totals);
    for (const part of extraction.unreadable) issues.push({ level: "warning", message: `Couldn't read clearly: ${part}` });
    if (extraction.institution && !extraction.institution.toLowerCase().includes(college.name.toLowerCase())) {
      issues.push({ level: "warning", message: `This transcript is from ${extraction.institution}, not ${college.name}. Its courses may count as transfer credit.` });
    }
    return Response.json({ terms, issues, totals: extraction.totals }, { headers: { "cache-control": "no-store" } });
  } catch (err) {
    await refundDailyQuota("transcript_usage", current.userId);
    console.error("Transcript read error:", logText(err));
    if (err instanceof TranscriptReadError) return textError(422, err.message);
    return textError(err instanceof Anthropic.APIError ? 502 : 503, errorText(err, WHO));
  }
}
