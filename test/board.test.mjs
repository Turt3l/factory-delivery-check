import test from "node:test";
import assert from "node:assert/strict";
import { Board } from "../lib/board.js";
import { summary } from "../lib/report.js";

test("add, finish and list", () => {
  const b = new Board();
  const t = b.add({ title: " write docs " });
  assert.equal(t.title, "write docs");
  b.finish(t.id);
  assert.equal(b.list("done").length, 1);
  assert.equal(summary(b), "0 open, 1 done");
});

test("a title is required", () => {
  assert.throws(() => new Board().add({ title: "  " }), /title-required/);
});
