import Anthropic from "@anthropic-ai/sdk";

// Shared helpers for the routes that call Claude.

export const MODEL = process.env.ADVISOR_MODEL ?? "claude-opus-5-5";

// Claude Opus 5.5 prices per million tokens.
const PRICE = { input: 4, cacheWrite: 5, cacheRead: 0.2, output: 20 };

/** Prints a request's tokens and an estimated cost, so you can watch your credits. */
export function logUsage(label: string, model: string, usage: Anthropic.Beta.BetaUsage) {
  const input = usage.input_tokens;
  const cacheWrite = usage.cache_creation_input_tokens ?? 0;
  const cacheRead = usage.cache_read_input_tokens ?? 0;
  const output = usage.output_tokens;
  const cost =
    (input * PRICE.input + cacheWrite * PRICE.cacheWrite + cacheRead * PRICE.cacheRead + output * PRICE.output) /
    1_000_000;
  console.log(
    `${label}: ${input} input, ${cacheWrite} cache write, ${cacheRead} cache read, ${output} output tokens, about $${cost.toFixed(4)}${model === "claude-opus-5-5" ? "" : " (estimate uses Opus 5.5 prices)"}`,
  );
  return cost;
}

/** A message for the student when a request to Claude fails. `who` is e.g. "The AI advisor". */
export function errorText(err: unknown, who: string) {
  if (err instanceof Anthropic.AuthenticationError) {
    return `${who}'s Claude sign-in or API key isn't valid. Run \`ant auth login\` again or check ANTHROPIC_API_KEY.`;
  }
  if (err instanceof Anthropic.RateLimitError) return `${who} is busy right now. Please try again in a minute.`;
  if (err instanceof Anthropic.BadRequestError && /credit balance/i.test(err.message)) {
    return `${who} is out of API credits.`;
  }
  return `Something went wrong reaching ${who.replace(/^The /, "the ")}. Please try again.`;
}

/** Short description of an error for the server log. */
export function logText(err: unknown) {
  return err instanceof Anthropic.APIError ? `${err.status} ${err.message}` : err;
}
