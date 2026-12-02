// Task model: creation and validation.
let counter = 0;

export function createTask({ title, due = null }) {
  if (typeof title !== "string" || title.trim() === "") throw new Error("title-required");
  if (due !== null && Number.isNaN(Date.parse(due))) throw new Error("invalid-due");
  counter += 1;
  return { id: "T" + counter, title: title.trim(), status: "open", due };
}

export function complete(task) {
  return { ...task, status: "done" };
}
