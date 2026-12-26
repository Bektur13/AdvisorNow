import "server-only";
import { db } from "@/lib/db";

// Daily limits for features that cost API credits. Each table has rows of
// (user_id, day, count); the row with user_id '*' counts everyone.

const ALL = "*";
type UsageTable = "plan_usage" | "transcript_usage";

/**
 * Counts one use for today. Returns null if allowed, or which limit was hit.
 * Both counters are incremented first and checked after, in one transaction,
 * so requests arriving at the same moment can't slip past the limits.
 */
export async function takeDailyQuota(
  table: UsageTable,
  userId: string,
  limits: { perStudent: number; total: number },
): Promise<"student" | "total" | null> {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const bump = async (id: string) =>
      (
        await client.query<{ count: number }>(
          `INSERT INTO ${table} (user_id, day, count) VALUES ($1, CURRENT_DATE, 1)
           ON CONFLICT (user_id, day) DO UPDATE SET count = ${table}.count + 1
           RETURNING count`,
          [id],
        )
      ).rows[0]!.count;
    const total = await bump(ALL);
    const mine = await bump(userId);
    const hit = total > limits.total ? "total" : mine > limits.perStudent ? "student" : null;
    await client.query(hit ? "ROLLBACK" : "COMMIT");
    return hit;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

/** Gives back a use that failed before producing anything. */
export async function refundDailyQuota(table: UsageTable, userId: string) {
  await db.query(
    `UPDATE ${table} SET count = GREATEST(count - 1, 0) WHERE user_id = ANY($1) AND day = CURRENT_DATE`,
    [[userId, ALL]],
  );
}
