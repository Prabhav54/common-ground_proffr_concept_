import { eq } from "drizzle-orm";
import { db, schema } from "@/db/client";
import { profileFactsSchema, type ProfileFacts } from "@/types/profile";

export type StoredProfile = { facts: ProfileFacts; rawText: string; testEmail: string | null; updatedAt: string };

export async function getProfile(sessionId: string): Promise<StoredProfile | null> {
  const row = await db.query.profiles.findFirst({ where: eq(schema.profiles.sessionId, sessionId) });
  if (!row) return null;
  return {
    facts: profileFactsSchema.parse(row.facts),
    rawText: row.rawText,
    testEmail: row.testEmail,
    updatedAt: row.updatedAt,
  };
}

export async function saveProfile(sessionId: string, facts: ProfileFacts, rawText?: string) {
  const updatedAt = new Date().toISOString();
  await db
    .insert(schema.profiles)
    .values({ sessionId, facts, rawText: rawText ?? "", updatedAt })
    .onConflictDoUpdate({
      target: schema.profiles.sessionId,
      set: rawText === undefined ? { facts, updatedAt } : { facts, rawText, updatedAt },
    });
}

export async function setTestEmail(sessionId: string, testEmail: string) {
  const existing = await getProfile(sessionId);
  if (!existing) {
    await db.insert(schema.profiles).values({
      sessionId,
      facts: profileFactsSchema.parse({}),
      testEmail,
      updatedAt: new Date().toISOString(),
    });
    return;
  }
  await db.update(schema.profiles).set({ testEmail }).where(eq(schema.profiles.sessionId, sessionId));
}
