# Sweety

A personal blood glucose log built with React, Express, Node.js and PostgreSQL. Record up to four readings per day, review a selected date and compare it with the month so far or the previous calendar month.

![Daily report with three readings](docs/daily.png)

## Run with Docker Desktop

Open a terminal in the project directory with Docker running in Linux container mode. Compose supplies local database settings and keeps the database in a named volume.

```sh
docker compose up -d --build
docker compose exec app npm run seed
```

Open [localhost:3000](http://localhost:3000). Use **demo@example.com** and **Sweety123!** or create an account. The seed creates fictional data for 45 days ending today and leaves today's dinner slot empty. Running it again leaves an existing demo account unchanged. Use only fictional data for this demo.

If startup takes time, check `docker compose logs app` for the listening message. Stop with `docker compose down`. To run the tests inside the running app container, use `docker compose exec app npm test` and `docker compose exec app npm run test:api`.

## Run locally without Docker

Use Node.js 24 with npm and PostgreSQL 17 or later. Run commands from the repository root.

1. Create an empty database in pgAdmin named sweety, or run `CREATE DATABASE sweety;` in a PostgreSQL admin session. The connection role needs permission to create tables in the public schema.
2. Copy `.env.example` to `.env` (PowerShell command `Copy-Item .env.example .env`). Set DATABASE_URL to your local PostgreSQL connection string with your database username and URL-encoded password. PORT defaults to 3000. Keep .env private.
3. Install, initialise and start the app.

```sh
npm ci
npm run seed
npm run build
npm start
```

The server and seed script both apply [schema.sql](server/schema.sql) automatically. Express serves the built React client and API on the same port. To work on React with live reloading, leave the API running on port 3000 and run `npm run dev` in a second terminal. Open the Vite URL it prints. If changing the server port, update the development proxy in vite.config.js too.

## Tests

- `npm test` runs five Node tests for dates, slots, value limits and summaries, plus five React Testing Library tests for the reading form. No database needed.
- `npm run test:api` runs an HTTP integration test using DATABASE_URL. Use a local test database. It creates two random test accounts, checks authentication, duplicate writes, ownership, editing, deletion, pagination, reports and logout, then removes its accounts.

## Reviewer walkthrough

1. Sign in as the demo user. Select Add next to After dinner. Enter 39 to trigger [validation](docs/validation.png), then save 121.
2. Edit the reading and check the average. Delete it to restore the original log.
3. Select [Month to date](docs/month.png) and [Previous month](docs/previous.png). Change the date to compare other periods. The chart shows daily means and the scrollable list shows the underlying readings.
4. Sign out and create another account to see the empty state. See the [mobile layout](docs/mobile.png).

## API

Send JSON bodies. Register or log in to receive a bearer token. Protected routes expect an Authorization header with the Bearer scheme.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | /register | Name, email and password using lowercase keys |
| POST | /login | Email and password |
| POST | /logout | Revoke this session |
| GET | /readings?page=1&limit=20 | Newest dates first, up to 100 results per page |
| POST | /readings | Add a reading |
| PUT | /readings/:id | Replace date, slot and value |
| DELETE | /readings/:id | Remove a reading |
| GET | /reports?day=2026-10-15&period=daily | Summary and rows for daily, mtd or monthly |

Example reading body

```json
{"day":"2026-10-15","slot":2,"value":118}
```

Slots 0 through 3 represent morning fasting, after breakfast, after lunch and after dinner. Each value must be a whole number from 40 through 600 mg/dL. A unique constraint on user, date and slot plus a slot range check enforce the four-reading maximum even when requests arrive together.

## Notes

- Dates use the India calendar (Asia/Kolkata). Reports include both endpoints. For October 15, the daily period is October 15, month to date covers October 1–15 and monthly covers September 1–30.
- Each recorded value has equal weight in the report average. Missing readings are excluded. A blank period has zero readings and no numeric extrema or mean. The chart leaves gaps on unrecorded days.
- Passwords use bcrypt at cost 12. Sessions use random tokens lasting 24 hours. The browser keeps its token in session storage and PostgreSQL stores a SHA-256 digest. Reading queries derive ownership from the session.
- This is a local demonstration. The Compose credentials and demo password are public examples. Before handling real data, I would add HTTPS, secure HTTP-only cookie sessions with CSRF protection, login rate limits, password recovery, session cleanup and a privacy review. I would also add per-user time zones and exportable reports.
