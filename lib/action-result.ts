import { ZodError } from "zod";

/** A refusal whose message is meant for the person using the app. */
export class UserError extends Error {}

export type ActionResult = { error: string } | undefined;

/**
 * Runs a server action body and returns refusals as data. Production builds hide the
 * message of anything *thrown* from an action, so it has to be returned instead.
 * Everything else (including redirects) is thrown on as usual.
 */
export async function runAction(body: () => Promise<unknown>): Promise<ActionResult> {
  try {
    await body();
  } catch (error) {
    if (error instanceof UserError) return { error: error.message };
    if (error instanceof ZodError) return { error: error.issues[0]?.message ?? "Invalid input" };
    throw error;
  }
}
