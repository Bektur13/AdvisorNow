import "server-only";
import { db } from "@/lib/db";

// Limits that protect the API credits. Override them in .env.local.
export const DAILY_LIMIT_PER_STUDENT = Number(process.env.ADVISOR_DAILY_LIMIT_PER_STUDENT ?? 20);
export const DAILY_LIMIT_TOTAL = Number(process.env.ADVISOR_DAILY_LIMIT_TOTAL ?? 100);

/**
 * Counts one advisor message for today. Returns why it's refused, or null if it's allowed.
 * Call `refundMessage` if the request to Claude fails before any answer is sent.
 */
export async function takeMessage(userId: string): Promise<string | null> {
  const total = await db.query<{ sum: string | null }>(
    "SELECT SUM(count) AS sum FROM advisor_usage WHERE day = CURRENT_DATE",
  );
  if (Number(total.rows[0]?.sum ?? 0) >= DAILY_LIMIT_TOTAL) {
    return "The AI advisor has reached today's limit for everyone. Please try again tomorrow.";
  }
  const mine = await db.query<{ count: number }>(
    `INSERT INTO advisor_usage (user_id, day, count) VALUES ($1, CURRENT_DATE, 1)
     ON CONFLICT (user_id, day) DO UPDATE SET count = advisor_usage.count + 1
     RETURNING count`,
    [userId],
  );
  if (mine.rows[0]!.count > DAILY_LIMIT_PER_STUDENT) {
    await refundMessage(userId);
    return `You've used your ${DAILY_LIMIT_PER_STUDENT} advisor messages for today. They reset tomorrow.`;
  }
  return null;
}

export async function refundMessage(userId: string) {
  await db.query(
    "UPDATE advisor_usage SET count = GREATEST(count - 1, 0) WHERE user_id = $1 AND day = CURRENT_DATE",
    [userId],
  );
}
