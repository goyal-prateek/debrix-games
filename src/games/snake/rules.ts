export type Direction = "up" | "down" | "left" | "right";
export type Cell = { x: number; y: number };
export type SnakeState = {
  body: Cell[];
  food: Cell | null;
  direction: Direction;
  score: number;
  over: boolean;
  won: boolean;
};
const opposite: Record<Direction, Direction> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};
export const canTurn = (current: Direction, next: Direction) =>
  opposite[current] !== next;
export function spawnFood(body: Cell[], random = Math.random): Cell | null {
  const empty = Array.from({ length: 144 }, (_, i) => ({
    x: i % 12,
    y: Math.floor(i / 12),
  })).filter((p) => !body.some((b) => b.x === p.x && b.y === p.y));
  return empty.length
    ? empty[Math.min(empty.length - 1, Math.floor(random() * empty.length))]
    : null;
}
export function startSnake(): SnakeState {
  const body = [
    { x: 4, y: 6 },
    { x: 3, y: 6 },
    { x: 2, y: 6 },
  ];
  return {
    body,
    food: { x: 8, y: 6 },
    direction: "right",
    score: 0,
    over: false,
    won: false,
  };
}
export function stepSnake(
  state: SnakeState,
  requested: Direction,
  random = Math.random,
): SnakeState {
  if (state.over || state.won) return state;
  const direction = canTurn(state.direction, requested)
    ? requested
    : state.direction;
  const head = { ...state.body[0] };
  head.x += direction === "right" ? 1 : direction === "left" ? -1 : 0;
  head.y += direction === "down" ? 1 : direction === "up" ? -1 : 0;
  const eating = head.x === state.food?.x && head.y === state.food?.y;
  const occupied = eating ? state.body : state.body.slice(0, -1);
  if (
    head.x < 0 ||
    head.x >= 12 ||
    head.y < 0 ||
    head.y >= 12 ||
    occupied.some((p) => p.x === head.x && p.y === head.y)
  )
    return { ...state, direction, over: true };
  const body = [head, ...state.body];
  if (!eating) body.pop();
  const food = eating ? spawnFood(body, random) : state.food;
  return {
    body,
    food,
    direction,
    score: state.score + (eating ? 1 : 0),
    over: false,
    won: food === null,
  };
}
