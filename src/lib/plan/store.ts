import "server-only";
import { db } from "@/lib/db";
import type { PlanDraft, PlanIssue, SavedPlan } from "./types";

// Generating a plan costs more than a chat message, so the limits are lower.
export const PLAN_LIMIT_PER_STUDENT = Number(process.env.PLAN_DAILY_LIMIT_PER_STUDENT ?? 5);
export const PLAN_LIMIT_TOTAL = Number(process.env.PLAN_DAILY_LIMIT_TOTAL ?? 30);

const ALL = "*";

/**
 * Counts one plan generation for today. Returns why it's refused, or null if allowed.
 * Both counters are incremented first and checked after, in one transaction, so
 * requests arriving at the same moment can't slip past the limits.
 */
export async function takePlanQuota(userId: string): Promise<string | null> {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const bump = (id: string) =>
      client.query<{ count: number }>(
        `INSERT INTO plan_usage (user_id, day, count) VALUES ($1, CURRENT_DATE, 1)
         ON CONFLICT (user_id, day) DO UPDATE SET count = plan_usage.count + 1
         RETURNING count`,
        [id],
      );
    const total = (await bump(ALL)).rows[0]!.count;
    const mine = (await bump(userId)).rows[0]!.count;
    if (total > PLAN_LIMIT_TOTAL) {
      await client.query("ROLLBACK");
      return "Plan generation has reached today's limit for everyone. Please try again tomorrow.";
    }
    if (mine > PLAN_LIMIT_PER_STUDENT) {
      await client.query("ROLLBACK");
      return `You've generated ${PLAN_LIMIT_PER_STUDENT} plans today. You can make a new one tomorrow.`;
    }
    await client.query("COMMIT");
    return null;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

/** Gives back a generation that failed before a plan was saved. */
export async function refundPlanQuota(userId: string) {
  await db.query(
    "UPDATE plan_usage SET count = GREATEST(count - 1, 0) WHERE user_id = ANY($1) AND day = CURRENT_DATE",
    [[userId, ALL]],
  );
}

type Row = {
  id: number;
  version: number;
  plan: PlanDraft;
  issues: PlanIssue[];
  request: string | null;
  created_at: Date;
};

function toSaved(row: Row): SavedPlan {
  return {
    ...row.plan,
    id: row.id,
    version: row.version,
    issues: row.issues,
    request: row.request,
    createdAt: row.created_at.toISOString(),
  };
}

export async function savePlan(
  userId: string,
  plan: PlanDraft,
  issues: PlanIssue[],
  request: string | null,
): Promise<SavedPlan> {
  const { rows } = await db.query<Row>(
    `INSERT INTO academic_plans (user_id, version, plan, issues, request)
     VALUES ($1, COALESCE((SELECT MAX(version) FROM academic_plans WHERE user_id = $1), 0) + 1, $2, $3, $4)
     RETURNING id, version, plan, issues, request, created_at`,
    [userId, JSON.stringify(plan), JSON.stringify(issues), request],
  );
  return toSaved(rows[0]!);
}

export async function latestPlan(userId: string): Promise<SavedPlan | null> {
  const { rows } = await db.query<Row>(
    `SELECT id, version, plan, issues, request, created_at FROM academic_plans
     WHERE user_id = $1 ORDER BY version DESC LIMIT 1`,
    [userId],
  );
  return rows[0] ? toSaved(rows[0]) : null;
}
