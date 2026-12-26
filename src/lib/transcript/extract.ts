import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { logUsage, MODEL } from "@/lib/claude";
import type { College } from "@/lib/college-types";
import type { TranscriptExtraction } from "./check";

// Claude reads an unofficial transcript (PDF or screenshot) and returns its
// courses as JSON. The file is only held in memory for this request.

export const TRANSCRIPT_TYPES = {
  "application/pdf": "pdf",
  "image/png": "image",
  "image/jpeg": "image",
  "image/webp": "image",
} as const;
export type TranscriptType = keyof typeof TRANSCRIPT_TYPES;

export class TranscriptReadError extends Error {}

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["isTranscript", "institution", "terms", "totals", "unreadable"],
  properties: {
    isTranscript: { type: "boolean", description: "False if this isn't a student transcript or academic record." },
    institution: { type: "string", description: "The college that issued it." },
    terms: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["term", "courses"],
        properties: {
          term: { type: "string", description: 'Like "Fall 2025". Use "Transfer credits" for courses taken at other schools.' },
          courses: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["code", "title", "credits", "grade"],
              properties: {
                code: { type: "string", description: 'Subject and number exactly as printed, e.g. "ENGL& 101".' },
                title: { type: "string" },
                credits: { type: "number", description: "Credits attempted for the course." },
                grade: { type: "string", description: 'As printed, e.g. "B+", "F", "W", "P". Empty if in progress or no grade yet.' },
              },
            },
          },
        },
      },
    },
    totals: {
      type: "object",
      additionalProperties: false,
      required: ["earnedCredits", "gpa"],
      properties: {
        earnedCredits: { type: ["number", "null"], description: "Total earned credits printed on the transcript (all institutions), or null." },
        gpa: { type: ["number", "null"], description: "Cumulative GPA printed for this college, or null." },
      },
    },
    unreadable: { type: "array", items: { type: "string" }, description: "Anything you couldn't read clearly. Empty if all clear." },
  },
};

export async function readTranscript(
  client: Anthropic,
  college: College,
  file: { type: TranscriptType; base64: string },
): Promise<TranscriptExtraction> {
  const media: Anthropic.Beta.BetaContentBlockParam =
    TRANSCRIPT_TYPES[file.type] === "pdf"
      ? { type: "document", source: { type: "base64", media_type: "application/pdf", data: file.base64 } }
      : { type: "image", source: { type: "base64", media_type: file.type as "image/png", data: file.base64 } };

  const stream = client.beta.messages.stream({
    model: MODEL,
    max_tokens: 16000,
    // Copying a table needs care, not deep reasoning.
    output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: `You read unofficial transcripts for AdvisorNow, a degree planner for ${college.name} students. Copy every course exactly as printed: do not fix, guess or add anything. Terms are ${college.termSystem}s (${college.terms.join(", ")}). Include courses in progress or registered for a future term with an empty grade. Put courses from other schools under "Transfer credits". Ignore names, student ID numbers, addresses and birth dates: don't include them anywhere.`,
    messages: [
      {
        role: "user",
        content: [media, { type: "text", text: "Read this transcript." }],
      },
    ],
  });
  const final = await stream.finalMessage();
  logUsage("Transcript read", MODEL, final.usage);

  if (final.stop_reason === "refusal") throw new TranscriptReadError("This file couldn't be read. Try a different file.");
  if (final.stop_reason === "max_tokens") throw new TranscriptReadError("This transcript is too long to read in one go.");
  try {
    return JSON.parse(final.content.find((b) => b.type === "text")?.text ?? "") as TranscriptExtraction;
  } catch {
    throw new TranscriptReadError("The transcript couldn't be read. Try again.");
  }
}
