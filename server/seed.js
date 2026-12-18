import { setup, db } from "./db.js";
import bcrypt from "bcryptjs";
import { today } from "../rules.js";
await setup();
const client = await db.connect();
try {
  await client.query("BEGIN");
  const { rows } = await client.query(
    "INSERT INTO users(name,email,password_hash) VALUES('Maya Patel','demo@example.com',$1) ON CONFLICT DO NOTHING RETURNING id",
    [await bcrypt.hash("Sweety123!", 12)],
  );
  if (rows.length) {
    for (let i = 0; i < 45; i++) {
      const day = new Date(Date.parse(today()) - i * 86400000)
        .toISOString()
        .slice(0, 10);
      for (let slot = 0; slot < (i ? 4 : 3); slot++) {
        const value =
          [94, 132, 119, 127][slot] +
          Math.round(9 * Math.sin(i * 1.3 + slot) + 6 * Math.cos(i * 0.6));
        await client.query(
          "INSERT INTO readings(user_id,day,slot,value) VALUES($1,$2,$3,$4)",
          [rows[0].id, day, slot, value],
        );
      }
    }
  }
  await client.query("COMMIT");
  console.log(
    rows.length
      ? "Demo created"
      : "Demo email already exists. Nothing changed.",
  );
} catch (e) {
  await client.query("ROLLBACK");
  throw e;
} finally {
  client.release();
  await db.end();
}
