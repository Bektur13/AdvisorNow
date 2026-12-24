import "server-only";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { authOptions } from "./auth-options";

export const auth = betterAuth({
  ...authOptions,
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;

/** The signed-in user's session, or null. For Server Components and route handlers. */
export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}
