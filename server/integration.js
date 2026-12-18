import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { app } from "./app.js";
import { db, setup } from "./db.js";
test("authentication, concurrent inserts, isolation, edit, reports and deletion", async (t) => {
  await setup();
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const emails = [randomUUID() + "@example.com", randomUUID() + "@example.com"];
  t.after(async () => {
    server.close();
    await db.query("DELETE FROM users WHERE email=ANY($1)", [emails]);
    await db.end();
  });
  async function request(path, method = "GET", token = "", body, status = 200) {
    const r = await fetch(
      "http://127.0.0.1:" + server.address().port + "/" + path,
      {
        method,
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      },
    );
    if (status) assert.equal(r.status, status, path);
    return status === null ? r.status : r.status === 204 ? null : r.json();
  }
  await request("readings", "GET", "", undefined, 401);
  const credentials = {
    name: "Test",
    email: emails[0],
    password: "Example123",
  };
  await request("register", "POST", "", credentials, 201);
  await request(
    "login",
    "POST",
    "",
    { ...credentials, password: "wrong" },
    401,
  );
  const a = (await request("login", "POST", "", credentials)).token;
  const b = (
    await request(
      "register",
      "POST",
      "",
      { ...credentials, email: emails[1] },
      201,
    )
  ).token;
  const row = { day: "2024-02-29", slot: 0, value: 100 };
  await request("readings", "POST", a, { ...row, value: 39 }, 400);
  const statuses = await Promise.all(
    [1, 2].map(() => request("readings", "POST", a, row, null)),
  );
  assert.deepEqual(statuses.sort(), [201, 409]);
  const path = "readings/" + (await request("readings", "GET", a))[0].id;
  await request(path, "PUT", b, row, 404);
  await request(path, "DELETE", b, undefined, 404);
  const report = "reports?day=2024-03-01&period=monthly";
  assert.equal((await request(report, "GET", b)).count, 0);
  await request(path, "PUT", a, { ...row, value: 120 });
  assert.equal((await request(report, "GET", a)).average, 120);
  for (let slot = 1; slot <= 3; slot++)
    await request("readings", "POST", a, { ...row, slot }, 201);
  assert.match(
    (await request("readings", "POST", a, row, 409)).error,
    /only 4/,
  );
  assert.equal((await request("readings?page=2&limit=1", "GET", a))[0].slot, 1);
  await request(path, "DELETE", a, undefined, 204);
  assert.equal((await request(report, "GET", a)).count, 3);
  await request("logout", "POST", a, undefined, 204);
  await request("readings", "GET", a, undefined, 401);
});
