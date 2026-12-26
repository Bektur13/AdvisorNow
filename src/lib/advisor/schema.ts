// No "server-only" here: the migration script imports this outside Next.js.
export const CREATE_USAGE_TABLE = `
  CREATE TABLE IF NOT EXISTS advisor_usage (
    user_id text NOT NULL,
    day date NOT NULL DEFAULT CURRENT_DATE,
    count integer NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, day)
  )`;
