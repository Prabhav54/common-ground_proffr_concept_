import { migrate } from "drizzle-orm/libsql/migrator";
import { db } from "../src/db/client";

async function main() {
  await migrate(db, { migrationsFolder: "drizzle" });
  console.log("migrations applied");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
