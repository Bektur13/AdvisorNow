import "server-only";
import { db } from "@/lib/db";
import { refundDailyQuota, takeDailyQuota } from "@/lib/quota";
import type { PlanDraft, PlanIssue, SavedPlan } from "./types";

// Generating a plan costs more than a chat message, so the limits are lower.
export const PLAN_LIMIT_PER_STUDENT = Number(process.env.PLAN_DAILY_LIMIT_PER_STUDENT ?? 5);
export const PLAN_LIMIT_TOTAL = Number(process.env.PLAN_DAILY_LIMIT_TOTAL ?? 30);

/** Counts one plan generation for today. Returns why it's refused, or null if allowed. */
export async function takePlanQuota(userId: string): Promise<string | null> {
  const hit = await takeDailyQuota("plan_usage", userId, { perStudent: PLAN_LIMIT_PER_STUDENT, total: PLAN_LIMIT_TOTAL });
  if (hit === "total") return "Plan generation has reached today's limit for everyone. Please try again tomorrow.";
  if (hit === "student") return `You've generated ${PLAN_LIMIT_PER_STUDENT} plans today. You can make a new one tomorrow.`;
  return null;
}

/** Gives back a generation that failed before a plan was saved. */
export function refundPlanQuota(userId: string) {
  return refundDailyQuota("plan_usage", userId);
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
