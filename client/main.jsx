import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Droplet,
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Layers,
  Plus,
  Trash2,
  Pencil,
  Sunrise,
  Coffee,
  Sun,
  Moon,
  LogOut,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";
import { today, slots, summary } from "../rules";
import ReadingForm from "./ReadingForm";
import "./style.css";

async function api(path, method = "GET", body) {
  const token = JSON.parse(sessionStorage.getItem("account"))?.token;
  const response = await fetch("/" + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify(body),
  });
  if (response.status === 204) return;
  const result = await response.json();
  if (response.status === 401 && token) {
    sessionStorage.clear();
    location.reload();
    throw Error("Session expired");
  }
  if (!response.ok) throw Error(result.error);
  return result;
}
const brand = (
  <strong className="brand">
    <Droplet fill="currentColor" />
    Sweety
  </strong>
);
function Login({ enter }) {
  const [signup, toggle] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      enter(
        await api(
          signup ? "register" : "login",
          "POST",
          Object.fromEntries(new FormData(e.currentTarget)),
        ),
      );
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <main className="login">
      <form className="card" onSubmit={submit}>
        {brand}
        <h1>{signup ? "Create account" : "Welcome back"}</h1>
        <p>
          {signup
            ? "Start your personal glucose log."
            : "Sign in to your glucose tracker."}
        </p>
        {signup && (
          <label>
            Name
            <input required name="name" autoComplete="name" />
          </label>
        )}
        <label>
          Email
          <input type="email" required name="email" autoComplete="email" />
        </label>
        <label>
          Password
          <input
            type="password"
            name="password"
            required
            autoComplete={signup ? "new-password" : "current-password"}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={busy}>
          {signup ? "Create account" : "Sign in"} <ChevronRight />
        </button>
        <button
          type="button"
          onClick={() => {
            toggle(!signup);
            setError("");
          }}
        >
          {signup
            ? "Already registered? Sign in"
            : "New to Sweety? Create account"}
        </button>
      </form>
    </main>
  );
}
const periods = {
  daily: "Daily",
  mtd: "Month to date",
  monthly: "Previous month",
};
const icons = [Sunrise, Coffee, Sun, Moon];
const format = (day) =>
  new Date(day).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
function Chart({ rows, daily, bounds }) {
  const points = daily
    ? slots.map((s, i) => [s, rows.find((r) => r.slot === i)?.value])
    : Array.from({ length: Number(bounds[1].slice(-2)) }, (_, i) => [
        i + 1,
        summary(rows.filter((r) => Number(r.day.slice(-2)) === i + 1)).average,
      ]);
  const values = points.map((p) => p[1]).filter(Boolean);
  const bottom = Math.floor(Math.min(...values) / 10) * 10 - 10;
  const step = Math.ceil((Math.max(...values) - bottom + 5) / 20) * 5;
  const x = (i) => 60 + (400 * i) / Math.max(1, points.length - 1),
    y = (v) => 198 - ((v - bottom) * 41) / step;
  return (
    <section className="card chart">
      <h2>{daily ? "Daily trend" : "Daily averages"}</h2>
      <p>mg/dL · {daily ? "By time slot" : "By day of month"}</p>
      <svg viewBox="0 0 500 244" role="img" aria-label="Glucose trend">
        <defs>
          <linearGradient id="fill" x2="0" y2="1">
            <stop stopColor="#6ad7b7" stopOpacity=".45" />
            <stop offset="1" stopColor="#6ad7b7" stopOpacity="0" />
          </linearGradient>
        </defs>
        {Array.from({ length: 5 }, (_, i) => (
          <g key={i}>
            <text x="0" y={203 - i * 41}>
              {bottom + i * step}
            </text>
            <path
              d={"M42 " + (198 - i * 41) + "h448"}
              stroke="#dee8e6"
              strokeDasharray="4 4"
            />
          </g>
        ))}
        {points.map(([s, v], i) => {
          const previous = points[i - 1]?.[1];
          const line =
            previous && v
              ? "M" + x(i - 1) + " " + y(previous) + " L" + x(i) + " " + y(v)
              : null;
          return (
            <g key={s}>
              {line && (
                <>
                  <path
                    d={line + " V198 H" + x(i - 1) + "Z"}
                    fill="url(#fill)"
                  />
                  <path d={line} stroke="#00856e" strokeWidth="3" />
                </>
              )}
              {(daily || i % Math.ceil(points.length / 8) === 0) && (
                <text textAnchor="middle" x={x(i)} y="229">
                  {daily ? ["Fasting", "Breakfast", "Lunch", "Dinner"][i] : s}
                </text>
              )}
            </g>
          );
        })}
        {points.map(([s, v], i) =>
          v ? (
            <circle
              key={s}
              cx={x(i)}
              cy={y(v)}
              r={daily ? 6 : 4}
              fill="#00856e"
              stroke="white"
              strokeWidth="2"
            >
              <title>
                {s} · {v} mg/dL
              </title>
            </circle>
          ) : null,
        )}
      </svg>
    </section>
  );
}
function Dialog({ close, children }) {
  const ref = useRef();
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={close}>
      {children}
    </dialog>
  );
}
function Dashboard({ user, exit }) {
  const [day, setDay] = useState(today),
    [period, setPeriod] = useState("daily"),
    [data, setData] = useState(null),
    [edit, setEdit] = useState(null),
    [error, setError] = useState(""),
    [version, refresh] = useState(0);
  const daily = period === "daily";
  useEffect(() => {
    let active = true;
    setData(null);
    setError("");
    api("reports?day=" + day + "&period=" + period)
      .then((d) => {
        if (active) setData(d);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [day, period, version]);
  const next = (offset) =>
    new Date(Date.parse(day) + offset * 86400000).toISOString().slice(0, 10);
  const close = () => setEdit(null);
  async function save(body) {
    await api(
      edit.id ? "readings/" + edit.id : "readings",
      edit.id ? "PUT" : "POST",
      body,
    );
    close();
    setPeriod("daily");
    setDay(body.day);
    refresh((n) => n + 1);
  }
  async function remove(row) {
    if (!confirm("Delete " + slots[row.slot] + " on " + format(row.day) + "?"))
      return;
    try {
      await api("readings/" + row.id, "DELETE");
      refresh((n) => n + 1);
    } catch (e) {
      setError(e.message);
    }
  }
  const list = daily
    ? slots.map(
        (s, i) => data?.rows.find((r) => r.slot === i) || { day, slot: i },
      )
    : data?.rows;
  return (
    <>
      <header>
        <div className="row wrap">
          {brand}
          <div className="row">
            <span className="avatar">{user.name[0].toUpperCase()}</span>
            <span className="name">{user.name}</span>
            <button aria-label="Sign out" onClick={exit}>
              <LogOut />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="row title">
          <div>
            <small>PERSONAL LOG</small>
            <h1>Glucose overview</h1>
          </div>
          <button
            className="primary"
            onClick={() =>
              setEdit(list?.find((r) => !r.id) || { day, slot: 0 })
            }
          >
            <Plus /> Add reading
          </button>
        </div>
        <div className="row controls">
          <nav>
            {Object.entries(periods).map(([k, label]) => (
              <button
                key={k}
                aria-pressed={period === k}
                onClick={() => setPeriod(k)}
              >
                {label}
              </button>
            ))}
          </nav>
          <div className="row date">
            <button aria-label="Previous day" onClick={() => setDay(next(-1))}>
              <ChevronLeft />
            </button>
            <input
              aria-label="Report date"
              type="date"
              value={day}
              max={today()}
              onChange={(e) => {
                if (e.target.value && e.target.validity.valid)
                  setDay(e.target.value);
              }}
            />
            <button
              aria-label="Next day"
              disabled={day >= today()}
              onClick={() => setDay(next(1))}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
        {error && <p role="alert">{error}</p>}
        {data && (
          <>
            <p className="range">
              {daily ? format(day) : data.bounds.map(format).join(" – ")}
            </p>
            <div className="stats">
              {[
                ["Average", data.average?.toFixed(1), Activity],
                ["Highest", data.highest, ArrowUpRight],
                ["Lowest", data.lowest, ArrowDownRight],
                ["Readings", data.count, Layers],
              ].map(([label, v, Icon], i) => (
                <div className="card" key={label}>
                  <div className="row">
                    {label}
                    <i>
                      <Icon />
                    </i>
                  </div>
                  <b>{v ?? "—"}</b> {i < 3 ? "mg/dL" : daily ? "/ 4" : ""}
                </div>
              ))}
            </div>
            {!data.count && (
              <p className="empty">
                No readings yet for this period. Add a reading or choose another
                date.
              </p>
            )}
            <div className="grid">
              {!!data.count && (
                <Chart rows={data.rows} daily={daily} bounds={data.bounds} />
              )}
              {!!list.length && (
                <section className="card log">
                  <h2>{daily ? "Reading log" : "All readings"}</h2>
                  <p>
                    {daily
                      ? data.count + " of 4 slots recorded"
                      : "Individual values in mg/dL"}
                  </p>
                  <div className="scroll">
                    {list.map((r) => {
                      const Icon = icons[r.slot];
                      return (
                        <div
                          className="row entry"
                          key={r.id || r.slot + "empty"}
                        >
                          <i>
                            <Icon />
                          </i>
                          <div className="slot">
                            {!daily && <div>{format(r.day)}</div>}
                            {slots[r.slot]}
                          </div>
                          {r.id ? (
                            <>
                              <strong>
                                {r.value} <span>mg/dL</span>
                              </strong>
                              <button
                                aria-label={"Edit " + slots[r.slot]}
                                onClick={() => setEdit(r)}
                              >
                                <Pencil />
                              </button>
                              <button
                                aria-label={"Delete " + slots[r.slot]}
                                onClick={() => remove(r)}
                              >
                                <Trash2 />
                              </button>
                            </>
                          ) : (
                            <button onClick={() => setEdit(r)}>
                              <Plus /> Add
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          </>
        )}
        {edit && (
          <Dialog close={close}>
            <ReadingForm initial={edit} close={close} onSave={save} />
          </Dialog>
        )}
      </main>
    </>
  );
}
function App() {
  const [user, setUser] = useState(() =>
    JSON.parse(sessionStorage.getItem("account")),
  );
  function enter(u) {
    sessionStorage.setItem("account", JSON.stringify(u));
    setUser(u);
  }
  async function exit() {
    try {
      await api("logout", "POST");
    } finally {
      sessionStorage.removeItem("account");
      setUser(null);
    }
  }
  return user ? <Dashboard user={user} exit={exit} /> : <Login enter={enter} />;
}
createRoot(document.getElementById("root")).render(<App />);
