// A board holds tasks and answers simple questions about them.
import { createTask, complete, isCalendarDate, nextOccurrence } from "./tasks.js";

export class Board {
  constructor() {
    this.tasks = new Map();
  }
  add(input) {
    const task = createTask(input);
    this.tasks.set(task.id, task);
    return task;
  }
  finish(id) {
    const task = this.tasks.get(id);
    if (!task) throw new Error("unknown-task");
    const done = complete(task);
    const next = task.status === "open" ? nextOccurrence(task) : null;
    this.tasks.set(id, done);
    if (next) this.tasks.set(next.id, next);
    return done;
  }
  list(status) {
    const all = [...this.tasks.values()];
    return status ? all.filter((t) => t.status === status) : all;
  }
  overdue(asOf) {
    if (!isCalendarDate(asOf)) throw new Error("invalid-as-of: expected a YYYY-MM-DD calendar date");
    return this.list("open").filter(({ due }) => isCalendarDate(due) && due < asOf);
  }
}
