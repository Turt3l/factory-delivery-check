// Task model: creation and validation.
let counter = 0;

export function isCalendarDate(value) {
  if (typeof value !== "string" || value.length !== 10 || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function createTask({ title, due = null, recurrence = null }) {
  if (typeof title !== "string" || title.trim() === "") throw new Error("title-required");
  if (recurrence === null) {
    if (due !== null && Number.isNaN(Date.parse(due))) throw new Error("invalid-due");
  } else {
    if (recurrence !== "daily" && recurrence !== "weekly" && recurrence !== "monthly") {
      throw new Error("invalid-recurrence: expected daily, weekly, monthly or null");
    }
    if (!isCalendarDate(due)) throw new Error("invalid-due: recurrence requires a YYYY-MM-DD calendar date");
  }
  counter += 1;
  const task = { id: "T" + counter, title: title.trim(), status: "open", due };
  if (recurrence !== null) task.recurrence = recurrence;
  return task;
}

export function complete(task) {
  return { ...task, status: "done" };
}

export function nextOccurrence({ title, due, recurrence }) {
  if (!recurrence) return null;

  const date = new Date(`${due}T00:00:00Z`);
  const day = date.getUTCDate();
  if (recurrence === "monthly") {
    // Day zero of the following month gives the target month's last day.
    date.setUTCMonth(date.getUTCMonth() + 2, 0);
    date.setUTCDate(Math.min(day, date.getUTCDate()));
  } else {
    date.setUTCDate(day + (recurrence === "weekly" ? 7 : 1));
  }
  if (date.getUTCFullYear() > 9999) throw new Error("next-due-out-of-range: exceeds 9999-12-31");
  return createTask({ title, due: date.toISOString().slice(0, 10), recurrence });
}
