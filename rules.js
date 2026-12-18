export const slots = [
  "Morning (fasting)",
  "After breakfast",
  "After lunch",
  "After dinner",
];
export function today() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata" }).format(
    new Date(),
  );
}
export function dateError(day) {
  if (
    typeof day !== "string" ||
    !/^[1-9]\d{3}-\d\d-\d\d$/.test(day) ||
    isNaN(Date.parse(day)) ||
    new Date(day).toISOString().slice(0, 10) !== day
  )
    return "Choose a valid date.";
  if (day > today()) return "Date cannot be in the future.";
}
export function readingError({ day, slot, value }) {
  if (value == null || value === "") return "Please enter a glucose value.";
  if (!Number.isInteger(value) || value < 40 || value > 600)
    return "Enter a whole number between 40 and 600 mg/dL.";
  if (!Number.isInteger(slot) || !slots[slot]) return "Choose a time slot.";
  return dateError(day);
}
export function range(day, period) {
  const first = day.slice(0, 8) + "01";
  if (period === "daily") return [day, day];
  if (period === "mtd") return [first, day];
  if (period === "monthly") {
    const last = new Date(Date.parse(first) - 86400000)
      .toISOString()
      .slice(0, 10);
    return [last.slice(0, 8) + "01", last];
  }
}
export function summary(rows) {
  const values = rows.map((r) => r.value);
  if (!values.length)
    return { count: 0, average: null, highest: null, lowest: null };
  const total = values.reduce((a, b) => a + b, 0);
  return {
    count: values.length,
    average: Math.round((total * 10) / values.length) / 10,
    highest: Math.max(...values),
    lowest: Math.min(...values),
  };
}
