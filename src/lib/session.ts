import { cookies } from "next/headers";
import { SESSION_COOKIE, SESSION_ID } from "./session-cookie";

export class NoSessionError extends Error {}

/**
 * Anonymous session id, set by src/proxy.ts. There is no login: the id only
 * keeps one visitor's profile and outreach apart from another's on the demo.
 */
export async function getSessionId(): Promise<string> {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!value || !SESSION_ID.test(value)) throw new NoSessionError("Session cookie missing; reload the page.");
  return value;
}
