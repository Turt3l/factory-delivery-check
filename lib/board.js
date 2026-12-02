// A board holds tasks and answers simple questions about them.
import { createTask, complete } from "./tasks.js";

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
    this.tasks.set(id, done);
    return done;
  }
  list(status) {
    const all = [...this.tasks.values()];
    return status ? all.filter((t) => t.status === status) : all;
  }
}
