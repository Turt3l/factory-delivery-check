import test from 'node:test';
import assert from 'node:assert/strict';
import { Board } from '../lib/board.js';
import { summary } from '../lib/report.js';

function boardWithDueDates() {
  const board = new Board();
  const earlier = board.add({ title: 'Earlier', due: '2024-02-28' });
  const leapDay = board.add({ title: 'Leap day', due: '2024-02-29' });
  board.add({ title: 'On the cutoff', due: '2024-03-01' });
  board.add({ title: 'After the cutoff', due: '2024-03-02' });
  const done = board.add({ title: 'Already completed', due: '2024-02-27' });
  board.finish(done.id);
  board.add({ title: 'No due date' });
  for (const due of [
    '2024-02-26T00:00:00Z', '2024/02/26', '2024-2-26', ' 2024-02-26 ',
    '2023-02-29', '2024-02-30', '1900-02-29', 0,
  ]) {
    board.add({ title: 'Legacy due value', due });
  }
  return { board, earlier, leapDay };
}

test('preserves legacy due values and the summary without a string date', () => {
  const board = new Board();
  assert.equal(board.add({ title: 'Omitted due date' }).due, null);
  for (const [index, due] of [
    null, '2024/02/26', ' 2024-02-26 ', '2024-02-26T08:00:00-05:00',
    '2023-02-29', '2024-02-30', 0,
  ].entries()) {
    const input = { title: 'Legacy due value', due };
    if (index % 2 === 0) input.recurrence = null;
    assert.equal(board.add(input).due, due);
  }
  assert.throws(() => board.add({ title: 'Invalid due date', due: 'not a date' }), /invalid-due/);

  const empty = new Board();
  const mixed = new Board();
  mixed.add({ title: 'Still open', due: '2024-02-26' });
  mixed.finish(mixed.add({ title: 'Completed' }).id);
  assert.equal(summary(mixed), '1 open, 1 done');
  assert.deepEqual([empty, mixed].map(summary), ['0 open, 0 done', '1 open, 1 done']);
  for (const asOf of [undefined, null, 0, false, {}]) {
    assert.equal(summary(mixed, asOf), '1 open, 1 done');
  }
});

test('lists only open tasks with exact calendar dates strictly before the cutoff', () => {
  const { board, earlier, leapDay } = boardWithDueDates();
  assert.deepEqual(board.overdue('2024-02-28'), []);
  assert.deepEqual(board.overdue('2024-02-29').map(({ id }) => id), [earlier.id]);
  assert.deepEqual(
    board.overdue('2024-03-01').map(({ id }) => id).sort(),
    [earlier.id, leapDay.id].sort(),
  );
});

test('dated summaries preserve the open and done counts, add the overdue count, and reject invalid dates', () => {
  const { board } = boardWithDueDates();
  for (const [asOf, expected] of [['2024-03-01', 2], ['2024-02-29', 1], ['2024-02-28', 0]]) {
    const report = summary(board, asOf);
    assert.match(report, /\b13 open, 1 done\b/, asOf);
    assert.match(report, new RegExp(`(?:\\b${expected}\\s+overdue\\b|\\boverdue\\s*[:=]?\\s*${expected}\\b)`, 'i'), asOf);
  }
  for (const asOf of [
    '', 'tomorrow', '2024-3-1', '2024/03/01', '2024-03-01 ', '2024-03-01\n',
    '2024-03-01T00:00:00Z', '2023-02-29', '2024-02-30', '+010000-01-01',
  ]) {
    assert.throws(() => summary(board, asOf), /as[-_ ]?of|date|cutoff|YYYY-MM-DD/i, JSON.stringify(asOf));
  }
});
