export type Shape = {
  name: string;
  cells: readonly (readonly [number, number])[];
};
export const SHAPES: readonly Shape[] = [
  { name: "Seed", cells: [[0, 0]] },
  {
    name: "Two across",
    cells: [
      [0, 0],
      [1, 0],
    ],
  },
  {
    name: "Two down",
    cells: [
      [0, 0],
      [0, 1],
    ],
  },
  {
    name: "Three across",
    cells: [
      [0, 0],
      [1, 0],
      [2, 0],
    ],
  },
  {
    name: "Three down",
    cells: [
      [0, 0],
      [0, 1],
      [0, 2],
    ],
  },
  {
    name: "Little corner",
    cells: [
      [0, 0],
      [0, 1],
      [1, 1],
    ],
  },
  {
    name: "Upper corner",
    cells: [
      [0, 0],
      [1, 0],
      [0, 1],
    ],
  },
  {
    name: "Right corner",
    cells: [
      [0, 0],
      [1, 0],
      [1, 1],
    ],
  },
  {
    name: "Lower corner",
    cells: [
      [1, 0],
      [0, 1],
      [1, 1],
    ],
  },
  {
    name: "Square",
    cells: [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ],
  },
  {
    name: "Zigzag",
    cells: [
      [0, 0],
      [1, 0],
      [1, 1],
      [2, 1],
    ],
  },
  {
    name: "Long corner",
    cells: [
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 2],
    ],
  },
  {
    name: "Cross",
    cells: [
      [1, 0],
      [0, 1],
      [1, 1],
      [2, 1],
      [1, 2],
    ],
  },
];
export type Grove = {
  board: number[];
  offers: (number | null)[];
  score: number;
  lines: number;
  over: boolean;
  placed: number[];
  cleared: { index: number; value: number }[];
  turn: number;
};
const deal = (random: () => number) =>
  Array.from({ length: 3 }, () =>
    Math.min(
      SHAPES.length - 1,
      Math.max(0, Math.floor(random() * SHAPES.length)),
    ),
  );
export function newGrove(random = Math.random): Grove {
  return {
    board: Array(64).fill(0),
    offers: deal(random),
    score: 0,
    lines: 0,
    over: false,
    placed: [],
    cleared: [],
    turn: 0,
  };
}
export function fits(
  board: readonly number[],
  shape: Shape,
  col: number,
  row: number,
): boolean {
  return (
    Number.isInteger(col) &&
    Number.isInteger(row) &&
    shape.cells.every(
      ([x, y]) =>
        col + x >= 0 &&
        col + x < 8 &&
        row + y >= 0 &&
        row + y < 8 &&
        board[(row + y) * 8 + col + x] === 0,
    )
  );
}
export function hasMoves(state: Pick<Grove, "board" | "offers">): boolean {
  return state.offers.some(
    (id) =>
      id !== null &&
      state.board.some((_, index) =>
        fits(state.board, SHAPES[id], index % 8, Math.floor(index / 8)),
      ),
  );
}
export function placePiece(
  state: Grove,
  slot: number,
  col: number,
  row: number,
  random = Math.random,
): Grove {
  const id = state.offers[slot];
  if (
    state.over ||
    id === null ||
    id === undefined ||
    !fits(state.board, SHAPES[id], col, row)
  )
    return state;
  const board = [...state.board],
    placed = SHAPES[id].cells.map(([x, y]) => (row + y) * 8 + col + x),
    value = (id % 4) + 1;
  for (const index of placed) board[index] = value;
  const rows = Array.from({ length: 8 }, (_, r) => r).filter((r) =>
    board.slice(r * 8, r * 8 + 8).every(Boolean),
  );
  const cols = Array.from({ length: 8 }, (_, c) => c).filter((c) =>
    Array.from({ length: 8 }, (_, r) => board[r * 8 + c]).every(Boolean),
  );
  const cleared = board.flatMap((value, index) =>
    value && (rows.includes(Math.floor(index / 8)) || cols.includes(index % 8))
      ? [{ index, value }]
      : [],
  );
  for (const { index } of cleared) board[index] = 0;
  let offers = state.offers.map((offer, i) => (i === slot ? null : offer));
  if (offers.every((id) => id === null)) offers = deal(random);
  const next = {
    board,
    offers,
    score: state.score + placed.length + 10 * (rows.length + cols.length),
    lines: state.lines + rows.length + cols.length,
    over: false,
    placed,
    cleared,
    turn: state.turn + 1,
  };
  next.over = !hasMoves(next);
  return next;
}
