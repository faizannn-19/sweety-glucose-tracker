import React, { useState } from "react";
import { readingError, slots } from "../rules.js";
export default function ReadingForm({ initial, onSave, close }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const reading = {
      day: data.get("day"),
      slot: Number(data.get("slot")),
      value: data.get("value") === "" ? "" : Number(data.get("value")),
    };
    const issue = readingError(reading);
    if (issue) return setError(issue);
    setBusy(true);
    try {
      await onSave(reading);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} noValidate>
      <h2>{initial.id ? "Edit" : "Add"} reading</h2>
      <label>
        Date
        <input type="date" name="day" defaultValue={initial.day} />
      </label>
      <label>
        Time slot
        <select name="slot" defaultValue={initial.slot}>
          {slots.map((s, i) => (
            <option key={s} value={i}>
              {s}
            </option>
          ))}
        </select>
      </label>
      <label>
        Glucose (mg/dL)
        <input
          autoFocus
          name="value"
          type="text"
          inputMode="numeric"
          defaultValue={initial.value}
          placeholder="40 – 600"
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <div className="row end">
        <button type="button" disabled={busy} onClick={close}>
          Cancel
        </button>
        <button disabled={busy} className="primary">
          Save reading
        </button>
      </div>
    </form>
  );
}
