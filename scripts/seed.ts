/**
 * Loads data/startups.json into the database. Safe to re-run: company and
 * people rows are replaced; user data (profiles, outreach) is left alone
 * unless a person it points to has been removed from the dataset.
 */
import fs from "node:fs";
import path from "node:path";
import { notInArray } from "drizzle-orm";
import { db, schema } from "../src/db/client";
import { startupsFileSchema } from "../src/types/startup";

async function main() {
  const file = startupsFileSchema.parse(
    JSON.parse(fs.readFileSync(path.resolve(__dirname, "../data/startups.json"), "utf8")),
  );

  const companyRows = file.companies.map(({ people: _people, ...c }) => c);
  const peopleRows = file.companies.flatMap((c) =>
    c.people.map((p) => ({ ...p, companyId: c.id })),
  );

  for (const row of companyRows) {
    await db.insert(schema.companies).values(row).onConflictDoUpdate({ target: schema.companies.id, set: row });
  }
  for (const row of peopleRows) {
    await db.insert(schema.people).values(row).onConflictDoUpdate({ target: schema.people.id, set: row });
  }

  await db.delete(schema.people).where(notInArray(schema.people.id, peopleRows.map((p) => p.id)));
  await db.delete(schema.companies).where(notInArray(schema.companies.id, companyRows.map((c) => c.id)));

  console.log(`seeded ${companyRows.length} companies, ${peopleRows.length} people`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
