// Creates or updates the auth tables (user, session, account, verification).
// Run with: npm run db:migrate
import { getMigrations } from "better-auth/db/migration";
import { authOptions } from "../src/lib/auth-options";
import { db } from "../src/lib/db";

const { toBeCreated, toBeAdded, runMigrations } = await getMigrations(authOptions);
if (!toBeCreated.length && !toBeAdded.length) {
  console.log("Database is up to date.");
} else {
  console.log("Creating tables:", toBeCreated.map((t) => t.table).join(", ") || "none");
  console.log("Adding columns to:", toBeAdded.map((t) => t.table).join(", ") || "none");
  await runMigrations();
  console.log("Done.");
}
await db.end();
