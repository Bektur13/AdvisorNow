// Creates or updates the auth tables (user, session, account, verification)
// the AI advisor's daily usage table, and the generated plan tables.
// Run with: npm run db:migrate
import { getMigrations } from "better-auth/db/migration";
import { authOptions } from "../src/lib/auth-options";
import { db } from "../src/lib/db";
import { CREATE_USAGE_TABLE } from "../src/lib/advisor/schema";
import {
  CREATE_PLAN_USAGE_TABLE,
  CREATE_PLANS_TABLE,
  CREATE_TRANSCRIPT_USAGE_TABLE,
  CREATE_TRANSCRIPTS_TABLE,
} from "../src/lib/plan/schema";

const { toBeCreated, toBeAdded, runMigrations } = await getMigrations(authOptions);
if (!toBeCreated.length && !toBeAdded.length) {
  console.log("Database is up to date.");
} else {
  console.log("Creating tables:", toBeCreated.map((t) => t.table).join(", ") || "none");
  console.log("Adding columns to:", toBeAdded.map((t) => t.table).join(", ") || "none");
  await runMigrations();
  console.log("Done.");
}
await db.query(CREATE_USAGE_TABLE);
console.log("Advisor usage table ready.");
await db.query(CREATE_PLANS_TABLE);
await db.query(CREATE_PLAN_USAGE_TABLE);
await db.query(CREATE_TRANSCRIPTS_TABLE);
await db.query(CREATE_TRANSCRIPT_USAGE_TABLE);
console.log("Plan and transcript tables ready.");
await db.end();
