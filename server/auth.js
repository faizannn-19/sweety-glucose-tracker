import bcrypt from "bcryptjs";
import { randomBytes, createHash } from "node:crypto";
import { db } from "./db.js";
const digest = (token) => createHash("sha256").update(token).digest("hex");
export async function authenticate(req, res, next) {
  const token = req.get("authorization")?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if (token) {
    req.digest = digest(token);
    const { rows } = await db.query(
      "SELECT user_id FROM sessions WHERE digest=$1 AND expires_at>now()",
      [req.digest],
    );
    if (rows.length) {
      req.uid = rows[0].user_id;
      return next();
    }
  }
  res.status(401).json({ error: "Please sign in again." });
}
export function account(register) {
  return async (req, res) => {
    const { name, email, password } = req.body ?? {};
    if (
      typeof email !== "string" ||
      !/^\S+@[^@\s]+\.\S+$/.test(email.trim()) ||
      typeof password !== "string" ||
      !password
    )
      return res
        .status(400)
        .json({ error: "Enter a valid email and password." });
    const address = email.trim().toLowerCase();
    let user;
    if (register) {
      if (typeof name !== "string" || !name.trim() || name.trim().length > 80)
        return res
          .status(400)
          .json({ error: "Enter a name up to 80 characters." });
      if (password.length < 8 || Buffer.byteLength(password) > 72)
        return res
          .status(400)
          .json({ error: "Use at least 8 characters and at most 72 bytes." });
      const result = await db.query(
        "INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id,name",
        [name.trim(), address, await bcrypt.hash(password, 12)],
      );
      user = result.rows[0];
      if (!user)
        return res
          .status(409)
          .json({ error: "Email already registered. Please sign in." });
    } else {
      user = (await db.query("SELECT * FROM users WHERE email=$1", [address]))
        .rows[0];
      if (
        !user ||
        Buffer.byteLength(password) > 72 ||
        !(await bcrypt.compare(password, user.password_hash))
      )
        return res.status(401).json({ error: "Incorrect email or password." });
    }
    const token = randomBytes(32).toString("hex");
    await db.query("INSERT INTO sessions(digest,user_id) VALUES($1,$2)", [
      digest(token),
      user.id,
    ]);
    res.status(register ? 201 : 200).json({ token, name: user.name });
  };
}
