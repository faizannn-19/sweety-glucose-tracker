import "dotenv/config";
import pg from "pg";
import { readFile } from "node:fs/promises";
if (!process.env.DATABASE_URL) throw Error("Set DATABASE_URL in .env");
export const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
export async function setup() {
  await db.query(
    await readFile(new URL("./schema.sql", import.meta.url), "utf8"),
  );
}
