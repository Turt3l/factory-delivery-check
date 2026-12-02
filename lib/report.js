// Plain-text summary of a board.
export function summary(board) {
  const open = board.list("open").length;
  const done = board.list("done").length;
  return `${open} open, ${done} done`;
}
