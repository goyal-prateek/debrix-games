export type Direction = "left" | "right" | "up" | "down";
export type Snapshot = { board: number[]; score: number };
export type Run = Snapshot & { previous?: Snapshot; continued?: boolean };

export function moveBoard(board: number[], direction: Direction) {
  const output = Array(16).fill(0);
  let gained = 0;
  const mergedCells: number[] = [];
  const moves: { from: number; to: number; value: number }[] = [];
  for (let line = 0; line < 4; line++) {
    const indices = Array.from({ length: 4 }, (_, i) =>
      direction === "left"
        ? line * 4 + i
        : direction === "right"
          ? line * 4 + 3 - i
          : direction === "up"
            ? i * 4 + line
            : (3 - i) * 4 + line,
    );
    const tiles = indices.filter((index) => board[index] !== 0);
    const values = tiles.map((index) => board[index]);
    const merged: number[] = [];
    for (let i = 0; i < values.length; i++) {
      const to = indices[merged.length];
      moves.push({ from: tiles[i], to, value: values[i] });
      if (values[i] === values[i + 1]) {
        moves.push({ from: tiles[i + 1], to, value: values[i + 1] });
        const value = values[i] * 2;
        mergedCells.push(indices[merged.length]);
        merged.push(value);
        gained += value;
        i++;
      } else merged.push(values[i]);
    }
    indices.forEach((index, i) => (output[index] = merged[i] || 0));
  }
  return {
    board: output,
    gained,
    merged: mergedCells,
    moves,
    changed: output.some((v, i) => v !== board[i]),
  };
}
export function canMove(board: number[]) {
  return board.some(
    (v, i) =>
      v === 0 ||
      (i % 4 < 3 && v === board[i + 1]) ||
      (i < 12 && v === board[i + 4]),
  );
}
export function spawnTile(board: number[], random = Math.random): number[] {
  const empty = board.flatMap((value, i) => (value === 0 ? [i] : []));
  if (!empty.length) return [...board];
  const next = [...board];
  next[empty[Math.min(empty.length - 1, Math.floor(random() * empty.length))]] =
    random() < 0.9 ? 2 : 4;
  return next;
}
export function newGame(): Run {
  return { board: spawnTile(spawnTile(Array(16).fill(0))), score: 0 };
}
