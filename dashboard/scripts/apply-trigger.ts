import "dotenv/config";
import { readFileSync } from "fs";
import { resolve } from "path";
import { Client } from "pg";

async function main() {
  const sql = readFileSync(
    resolve(__dirname, "../prisma/sql/notify_trigger.sql"),
    "utf-8",
  );

  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await client.query(sql);
    console.log("[db:trigger] notify_tx trigger installed successfully.");
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error("[db:trigger] failed:", err.message);
  process.exit(1);
});
