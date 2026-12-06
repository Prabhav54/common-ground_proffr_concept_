import { and, desc, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db, schema } from "@/db/client";
import type { FactUsed, OutreachStatus } from "@/types/outreach";

export type DraftInput = {
  personId: string;
  subject: string;
  body: string;
  tone: string;
  kind: string;
  provider: string;
  factsUsed: FactUsed[];
};

const now = () => new Date().toISOString();

function addDays(iso: string, days: number): string {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

/** One outreach row per (session, person): saving a draft again updates it. */
export async function saveDraft(sessionId: string, input: DraftInput) {
  const existing = await db.query.outreach.findFirst({
    where: and(eq(schema.outreach.sessionId, sessionId), eq(schema.outreach.personId, input.personId)),
  });
  const ts = now();
  if (existing) {
    await db
      .update(schema.outreach)
      .set({ ...input, updatedAt: ts })
      .where(eq(schema.outreach.id, existing.id));
    return existing.id;
  }
  const id = randomUUID();
  await db.insert(schema.outreach).values({
    id,
    sessionId,
    ...input,
    status: "draft",
    notes: "",
    createdAt: ts,
    updatedAt: ts,
  });
  return id;
}

/** Records a real send: who it went to, the Gmail thread, and a follow-up date five days out. */
export async function markSent(sessionId: string, id: string, sent: { recipient: string; messageId: string; threadUrl: string | null }) {
  const ts = now();
  await db
    .update(schema.outreach)
    .set({
      testRecipient: sent.recipient,
      messageId: sent.messageId || null,
      previewUrl: sent.threadUrl,
      status: "sent",
      sentAt: ts,
      followUpOn: addDays(ts, 5),
      updatedAt: ts,
    })
    .where(and(eq(schema.outreach.id, id), eq(schema.outreach.sessionId, sessionId)));
}

export async function updateOutreach(
  sessionId: string,
  id: string,
  patch: { status?: OutreachStatus; notes?: string; followUpOn?: string | null },
) {
  const result = await db
    .update(schema.outreach)
    .set({ ...patch, updatedAt: now() })
    .where(and(eq(schema.outreach.id, id), eq(schema.outreach.sessionId, sessionId)));
  return result.rowsAffected > 0;
}

export async function deleteOutreach(sessionId: string, id: string) {
  const result = await db
    .delete(schema.outreach)
    .where(and(eq(schema.outreach.id, id), eq(schema.outreach.sessionId, sessionId)));
  return result.rowsAffected > 0;
}

export async function listOutreach(sessionId: string) {
  const rows = await db
    .select({
      outreach: schema.outreach,
      personName: schema.people.name,
      personRole: schema.people.role,
      companyId: schema.companies.id,
      companyName: schema.companies.name,
    })
    .from(schema.outreach)
    .innerJoin(schema.people, eq(schema.outreach.personId, schema.people.id))
    .innerJoin(schema.companies, eq(schema.people.companyId, schema.companies.id))
    .where(eq(schema.outreach.sessionId, sessionId))
    .orderBy(desc(schema.outreach.updatedAt));

  const today = new Date().toISOString().slice(0, 10);
  return rows.map((r) => {
    const o = r.outreach;
    const overdue = (o.status === "sent" || o.status === "test_sent") && o.followUpOn !== null && o.followUpOn <= today;
    return {
      id: o.id,
      personId: o.personId,
      personName: r.personName,
      personRole: r.personRole,
      companyId: r.companyId,
      companyName: r.companyName,
      subject: o.subject,
      status: (overdue ? "follow_up_due" : o.status) as OutreachStatus,
      sentAt: o.sentAt,
      threadUrl: o.previewUrl,
      recipient: o.testRecipient,
      followUpOn: o.followUpOn,
      notes: o.notes,
      updatedAt: o.updatedAt,
    };
  });
}

export async function getOutreachForPerson(sessionId: string, personId: string) {
  return db.query.outreach.findFirst({
    where: and(eq(schema.outreach.sessionId, sessionId), eq(schema.outreach.personId, personId)),
  });
}

export type OutreachListItem = Awaited<ReturnType<typeof listOutreach>>[number];
