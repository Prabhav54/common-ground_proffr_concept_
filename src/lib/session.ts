import { cookies } from "next/headers";
import { SESSION_COOKIE, SESSION_ID } from "./session-cookie";
import { authConfig, USER_COOKIE } from "./auth/config";
import { verify } from "./auth/crypto";

export class NoSessionError extends Error {}

/** The signed-in user's id, if the sign-in cookie is present and valid. */
export async function getUserId(): Promise<string | null> {
  const { secret, enabled } = authConfig();
  if (!enabled) return null;
  return verify((await cookies()).get(USER_COOKIE)?.value, secret);
}

/** The anonymous visitor id set by src/proxy.ts. */
export async function getAnonymousId(): Promise<string | null> {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  return value && SESSION_ID.test(value) ? value : null;
}

/**
 * Whose data a request reads and writes: the signed-in account, or, before
 * sign-in, the anonymous visitor. Signing in moves the visitor's data over.
 */
export async function getSessionId(): Promise<string> {
  const user = await getUserId();
  if (user) return user;
  const anon = await getAnonymousId();
  if (!anon) throw new NoSessionError("Session cookie missing; reload the page.");
  return anon;
}
