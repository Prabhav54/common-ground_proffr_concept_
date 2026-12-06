import { eq } from "drizzle-orm";
import { db, schema } from "@/db/client";
import { authConfig, GOOGLE_SCOPES } from "@/lib/auth/config";
import { decrypt, encrypt } from "@/lib/auth/crypto";
import { refreshAccessToken, type GoogleTokens, type GoogleUser } from "@/lib/auth/google";

export const userIdFor = (sub: string) => `google:${sub}`;

const SEND_SCOPE = GOOGLE_SCOPES[3];

/** Creates or updates the user after Google sign-in and stores the (encrypted) tokens. */
export async function upsertGoogleUser(g: GoogleUser, tokens: GoogleTokens) {
  const { secret } = authConfig();
  const id = userIdFor(g.sub);
  const ts = new Date().toISOString();
  const canSend = tokens.scope.split(" ").includes(SEND_SCOPE);
  const sealedAccess = await encrypt(tokens.access_token, secret);
  const sealedRefresh = tokens.refresh_token ? await encrypt(tokens.refresh_token, secret) : undefined;
  const values = {
    email: g.email.toLowerCase(),
    name: g.name ?? "",
    picture: g.picture ?? null,
    accessToken: sealedAccess,
    accessExpiresAt: Date.now() + (tokens.expires_in - 60) * 1000,
    canSend,
    updatedAt: ts,
    ...(sealedRefresh ? { refreshToken: sealedRefresh } : {}),
  };
  await db
    .insert(schema.users)
    .values({ id, createdAt: ts, ...values })
    .onConflictDoUpdate({ target: schema.users.id, set: values });
  return id;
}

export async function getUser(id: string) {
  return (await db.query.users.findFirst({ where: eq(schema.users.id, id) })) ?? null;
}

/**
 * Moves what a visitor did before signing in (profile, drafts) onto their
 * account, unless the account already has its own profile.
 */
export async function claimAnonymousData(anonId: string, userId: string) {
  if (!anonId || anonId === userId) return;
  const own = await db.query.profiles.findFirst({ where: eq(schema.profiles.sessionId, userId) });
  if (!own) await db.update(schema.profiles).set({ sessionId: userId }).where(eq(schema.profiles.sessionId, anonId));
  await db.update(schema.outreach).set({ sessionId: userId }).where(eq(schema.outreach.sessionId, anonId));
}

export class NotConnectedError extends Error {}

/** A live access token for Gmail, refreshed when it is about to expire. */
export async function gmailAccessToken(userId: string): Promise<string> {
  const { secret } = authConfig();
  const user = await getUser(userId);
  if (!user?.canSend || !user.accessToken) throw new NotConnectedError("Connect Gmail to send.");
  if (user.accessExpiresAt && user.accessExpiresAt > Date.now()) return decrypt(user.accessToken, secret);
  if (!user.refreshToken) throw new NotConnectedError("Gmail access expired. Sign in again to send.");
  const fresh = await refreshAccessToken(await decrypt(user.refreshToken, secret));
  await db
    .update(schema.users)
    .set({
      accessToken: await encrypt(fresh.access_token, secret),
      accessExpiresAt: Date.now() + (fresh.expires_in - 60) * 1000,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(schema.users.id, userId));
  return fresh.access_token;
}

/** The signed-in user's address if they can send from Gmail, else null. */
export async function currentSender(userId: string | null): Promise<string | null> {
  if (!userId) return null;
  const user = await getUser(userId);
  return user?.canSend ? user.email : null;
}
