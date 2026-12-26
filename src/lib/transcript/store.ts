import "server-only";
import { db } from "@/lib/db";
import type { Term } from "@/lib/types";

/** How the record was entered. */
export type TranscriptSource = "upload" | "sample" | "none";

export type SavedTranscript = { id: number; terms: Term[]; source: TranscriptSource; createdAt: string };

// Reading a transcript is cheap but not free.
export const TRANSCRIPT_LIMIT_PER_STUDENT = Number(process.env.TRANSCRIPT_DAILY_LIMIT_PER_STUDENT ?? 10);
export const TRANSCRIPT_LIMIT_TOTAL = Number(process.env.TRANSCRIPT_DAILY_LIMIT_TOTAL ?? 60);

type Row = { id: number; terms: Term[]; source: TranscriptSource; created_at: Date };
const toSaved = (r: Row): SavedTranscript => ({ id: r.id, terms: r.terms, source: r.source, createdAt: r.created_at.toISOString() });

/** Only the confirmed courses are stored, never the uploaded file. */
export async function saveTranscript(userId: string, terms: Term[], source: TranscriptSource) {
  const { rows } = await db.query<Row>(
    `INSERT INTO student_transcripts (user_id, terms, source) VALUES ($1, $2, $3)
     RETURNING id, terms, source, created_at`,
    [userId, JSON.stringify(terms), source],
  );
  return toSaved(rows[0]!);
}

export async function latestTranscript(userId: string): Promise<SavedTranscript | null> {
  const { rows } = await db.query<Row>(
    `SELECT id, terms, source, created_at FROM student_transcripts
     WHERE user_id = $1 ORDER BY id DESC LIMIT 1`,
    [userId],
  );
  return rows[0] ? toSaved(rows[0]) : null;
}
