// Tables for generated plans. No "server-only" here: the migration script imports it.

/** Every generated plan is kept as a new version, so students can see how it changed. */
export const CREATE_PLANS_TABLE = `CREATE TABLE IF NOT EXISTS academic_plans (
  id serial PRIMARY KEY,
  user_id text NOT NULL,
  version integer NOT NULL,
  plan jsonb NOT NULL,
  issues jsonb NOT NULL,
  request text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, version)
)`;

/** Plan generations per student per day. The row with user_id '*' counts everyone. */
export const CREATE_PLAN_USAGE_TABLE = `CREATE TABLE IF NOT EXISTS plan_usage (
  user_id text NOT NULL,
  day date NOT NULL DEFAULT CURRENT_DATE,
  count integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
)`;
