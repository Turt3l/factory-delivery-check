// Plain-text summary of a board.
export function summary(board, asOf = null) {
  const open = board.list("open").length;
  const done = board.list("done").length;
  const counts = `${open} open, ${done} done`;
  if (typeof asOf !== "string") return counts;
  return `${counts}, ${board.overdue(asOf).length} overdue`;
}
