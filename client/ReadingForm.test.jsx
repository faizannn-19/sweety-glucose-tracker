// @vitest-environment jsdom
import React from "react";
import { test, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import ReadingForm from "./ReadingForm";
afterEach(cleanup);
function submit(value) {
  const save = vi.fn();
  render(
    <ReadingForm initial={{ day: "2024-01-01", slot: 2 }} onSave={save} />,
  );
  fireEvent.change(screen.getByLabelText(/Glucose/), { target: { value } });
  fireEvent.click(screen.getByText("Save reading"));
  return save;
}
test.each(["", "39", "601", "91.3"])('rejects invalid value "%s"', (v) => {
  expect(submit(v)).not.toHaveBeenCalled();
  expect(screen.getByRole("alert").textContent).toBeTruthy();
});
test("sends a numeric reading with its slot and date", () => {
  expect(submit("118")).toHaveBeenCalledWith({
    day: "2024-01-01",
    slot: 2,
    value: 118,
  });
});
