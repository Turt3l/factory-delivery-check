import test from 'node:test';
import assert from 'node:assert/strict';
import { Board } from '../lib/board.js';

test('validates recurrence values and requires exact calendar dates for recurring tasks', () => {
  const board = new Board();
  for (const recurrence of ['daily', 'weekly', 'monthly']) {
    const task = board.add({ title: 'Check in', recurrence, due: '2024-02-29' });
    assert.equal(task.recurrence, recurrence);
    assert.equal(task.due, '2024-02-29');
  }

  const taskCount = board.list().length;
  for (const recurrence of ['yearly', 'DAILY', ' daily ', '', 1, false, []]) {
    assert.throws(
      () => board.add({ title: 'Check in', recurrence, due: '2024-02-29' }),
      /recur|repeat|frequency/i,
      `recurrence ${JSON.stringify(recurrence)}`,
    );
  }

  const recurring = { title: 'Check in', recurrence: 'daily' };
  assert.throws(() => board.add(recurring), /due|date/i, 'omitted due date');
  for (const due of [
    null, 0, 20240229, '', 'February 29, 2024', '2024/02/29', '2024-2-29',
    ' 2024-02-29', '2024-02-29 ', '2024-02-29\n', '2024-02-29T00:00:00Z',
    '2024-02-29T23:00:00-02:00', '+010000-01-01', '2023-02-29',
    '2024-02-30', '2024-04-31', '2024-00-10', '2024-13-01', '2024-02-00',
  ]) {
    assert.throws(
      () => board.add({ ...recurring, due }),
      /due|date/i,
      `recurring due date ${JSON.stringify(due)}`,
    );
  }
  assert.equal(board.list().length, taskCount);
});

test('finishing retains the completed occurrence and creates one successor only once', () => {
  const board = new Board();
  const recurring = board.add({ title: '  Review notes  ', recurrence: 'weekly', due: '2024-01-28' });
  const once = board.add({ title: 'One-off' });
  const explicitNull = board.add({ title: 'Another one-off', recurrence: null, due: '2024-02-01' });

  const done = board.finish(recurring.id);
  assert.equal(done.id, recurring.id);
  assert.equal(done.status, 'done');
  assert.equal(done.title, 'Review notes');
  assert.equal(done.recurrence, 'weekly');
  assert.equal(done.due, '2024-01-28');
  assert.deepEqual(board.list('done'), [done]);

  const successors = board.list('open').filter(({ id }) => id !== once.id && id !== explicitNull.id);
  assert.equal(successors.length, 1);
  const [successor] = successors;
  assert.notEqual(successor.id, recurring.id);
  assert.equal(successor.title, done.title);
  assert.equal(successor.recurrence, done.recurrence);
  assert.equal(successor.status, 'open');
  assert.equal(successor.due, '2024-02-04');

  board.finish(recurring.id);
  board.finish(once.id);
  board.finish(explicitNull.id);
  assert.deepEqual(board.list('open'), [successor]);
  assert.deepEqual(new Set(board.list('done').map(({ id }) => id)), new Set([recurring.id, once.id, explicitNull.id]));
  assert.equal(board.list().length, 4);

  board.finish(successor.id);
  assert.equal(board.list('done').length, 4);
  const open = board.list('open');
  assert.equal(open.length, 1);
  assert.equal(open[0].due, '2024-02-11');
});

test('advances calendar dates and rejects overflow without changing the board', () => {
  const advances = [
    ['daily', '2024-04-30', '2024-05-01'],
    ['daily', '2023-12-31', '2024-01-01'],
    ['daily', '2024-02-28', '2024-02-29'],
    ['daily', '2024-02-29', '2024-03-01'],
    ['weekly', '2024-04-27', '2024-05-04'],
    ['weekly', '2023-12-28', '2024-01-04'],
    ['weekly', '2024-02-22', '2024-02-29'],
    ['weekly', '2024-02-27', '2024-03-05'],
    ['monthly', '2024-04-15', '2024-05-15'],
    ['monthly', '2024-03-31', '2024-04-30'],
    ['monthly', '2024-12-31', '2025-01-31'],
    ['monthly', '1900-01-31', '1900-02-28'],
    ['monthly', '2000-01-31', '2000-02-29'],
    ['daily', '0099-12-31', '0100-01-01'],
    ['weekly', '0099-12-25', '0100-01-01'],
    ['monthly', '0099-01-31', '0099-02-28'],
    ['daily', '9999-12-30', '9999-12-31'],
    ['weekly', '9999-12-24', '9999-12-31'],
    ['monthly', '9999-11-30', '9999-12-30'],
  ];
  for (const [recurrence, due, expected] of advances) {
    const board = new Board();
    const task = board.add({ title: 'Advance', recurrence, due });
    board.finish(task.id);
    assert.deepEqual(board.list('open').map((entry) => entry.due), [expected], `${recurrence} from ${due}`);
  }

  for (const [recurrence, due] of [
    ['daily', '9999-12-31'],
    ['weekly', '9999-12-25'],
    ['monthly', '9999-12-01'],
  ]) {
    const board = new Board();
    const existing = board.add({ title: 'Existing history' });
    board.finish(existing.id);
    const task = board.add({ title: 'At the upper limit', recurrence, due });
    const before = board.list().map((entry) => ({ ...entry }));

    for (let attempt = 0; attempt < 2; attempt += 1) {
      assert.throws(() => board.finish(task.id), /overflow|range|9999|next|year|date|due/i, `${recurrence} from ${due}`);
      assert.deepEqual(board.list(), before);
      assert.deepEqual(board.list('open').map(({ id }) => id), [task.id]);
      assert.deepEqual(board.list('done').map(({ id }) => id), [existing.id]);
    }
  }
});
