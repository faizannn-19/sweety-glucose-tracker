import express from "express";
import { db } from "./db.js";
import { account, authenticate } from "./auth.js";
import { dateError, range, summary, readingError, slots } from "../rules.js";
export const app = express();
app.use(express.json({ limit: "8kb" }));
app.use(express.static("dist"));
app.post("/register", account(true));
app.post("/login", account(false));
app.use(authenticate);
app.post("/logout", async (req, res) => {
  await db.query("DELETE FROM sessions WHERE digest=$1", [req.digest]);
  res.sendStatus(204);
});
const fields = "id,to_char(day,'YYYY-MM-DD') as day,slot,value";
app.get("/readings", async (req, res) => {
  const { page = "1", limit = "20" } = req.query;
  if (
    !/^[1-9]\d{0,5}$/.test(page) ||
    !/^[1-9]\d{0,2}$/.test(limit) ||
    limit > 100
  )
    return res.status(400).json({ error: "Invalid page or limit (1–100)." });
  const { rows } = await db.query(
    "SELECT " +
      fields +
      " FROM readings WHERE user_id=$1 ORDER BY day DESC,slot LIMIT $2 OFFSET $3",
    [req.uid, Number(limit), (page - 1) * limit],
  );
  res.json(rows);
});
app.get("/reports", async (req, res) => {
  const { day, period } = req.query;
  const error = dateError(day);
  const bounds = !error && range(day, period);
  if (!bounds)
    return res.status(400).json({ error: error || "Choose a report period." });
  const { rows } = await db.query(
    "SELECT " +
      fields +
      " FROM readings WHERE user_id=$1 AND day BETWEEN $2 AND $3 ORDER BY day,slot",
    [req.uid, ...bounds],
  );
  res.json({ bounds, rows, ...summary(rows) });
});
const missing = (res) => res.status(404).json({ error: "Reading not found." });
app.param("id", (req, res, next) =>
  /^[1-9]\d{0,9}$/.test(req.params.id) && Number(req.params.id) <= 2147483647
    ? next()
    : missing(res),
);
async function save(req, res) {
  const error = readingError(req.body ?? {});
  if (error) return res.status(400).json({ error });
  const { day, slot, value } = req.body;
  const id = req.params.id;
  const args = [req.uid, day, slot, value];
  const sql = id
    ? "UPDATE readings SET day=$2,slot=$3,value=$4 WHERE user_id=$1 AND id=$5"
    : "INSERT INTO readings(user_id,day,slot,value) VALUES($1,$2,$3,$4)";
  if (id) args.push(id);
  try {
    const { rows } = await db.query(sql + " RETURNING " + fields, args);
    if (!rows.length) return missing(res);
    res.status(id ? 200 : 201).json(rows[0]);
  } catch (e) {
    // The database constraint also handles concurrent submissions.
    if (e.code !== "23505") throw e;
    const { rowCount } = await db.query(
      "SELECT id FROM readings WHERE user_id=$1 AND day=$2 AND id<>$3",
      [req.uid, day, id || 0],
    );
    res
      .status(409)
      .json({
        error:
          rowCount === 4
            ? "You can add only 4 readings per day."
            : "You already have a reading for " +
              slots[slot] +
              " on this date.",
      });
  }
}
app.post("/readings", save);
app.put("/readings/:id", save);
app.delete("/readings/:id", async (req, res) => {
  const { rowCount } = await db.query(
    "DELETE FROM readings WHERE user_id=$1 AND id=$2",
    [req.uid, req.params.id],
  );
  if (!rowCount) return missing(res);
  res.sendStatus(204);
});
app.use((err, req, res, next) => {
  if (err.status === 400 || err.status === 413)
    return res.status(err.status).json({ error: "Invalid request body." });
  console.error(err.code || err.name);
  res
    .status(500)
    .json({ error: "Unable to process this request. Please try again." });
});
