export type Cell = { x: number; y: number };
export type Direction = "left" | "right" | "up" | "down";
export type Arrow = { id: number; cells: Cell[]; direction: Direction };
export type Garden = { size: number; arrows: Arrow[]; cleared: number[] };
export const vectors: Record<Direction, Cell> = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
};
export function canExit(state: Garden, id: number): boolean {
  const arrow = state.arrows.find((a) => a.id === id);
  if (!arrow || state.cleared.includes(id)) return false;
  const occupied = new Set(
    state.arrows
      .filter((a) => a.id !== id && !state.cleared.includes(a.id))
      .flatMap((a) => a.cells.map((c) => `${c.x},${c.y}`)),
  );
  const head = arrow.cells[arrow.cells.length - 1],
    delta = vectors[arrow.direction];
  for (
    let x = head.x + delta.x, y = head.y + delta.y;
    x >= 0 && y >= 0 && x < state.size && y < state.size;
    x += delta.x, y += delta.y
  ) {
    if (occupied.has(`${x},${y}`)) return false;
  }
  return true;
}
export const clearArrow = (state: Garden, id: number): Garden =>
  canExit(state, id) ? { ...state, cleared: [...state.cleared, id] } : state;
export const hint = (state: Garden): number | null =>
  state.arrows.find((a) => canExit(state, a.id))?.id ?? null;
export function garden(level: number): Garden {
  let seed = (level + 1) >>> 0;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const size = level < 2 ? 4 : 6;
  const arrows: Arrow[] = [];
  for (let y = 0; y < size; y += 2)
    for (let x = 0; x < size; x += 2) {
      const horizontal = random() < 0.5;
      for (let offset = 0; offset < 2; offset++)
        arrows.push({
          id: arrows.length,
          cells: horizontal
            ? [
                { x, y: y + offset },
                { x: x + 1, y: y + offset },
              ]
            : [
                { x: x + offset, y },
                { x: x + offset, y: y + 1 },
              ],
          direction: horizontal ? "right" : "down",
        });
    }
  let remaining: Garden = { size, arrows, cleared: [] };
  // Orient each piece along a legal removal sequence, so every layout is solvable.
  while (remaining.cleared.length < arrows.length) {
    const choices: Arrow[] = [];
    for (const arrow of arrows) {
      if (remaining.cleared.includes(arrow.id)) continue;
      for (const reversed of [false, true]) {
        const cells = reversed ? [...arrow.cells].reverse() : arrow.cells;
        const [tail, head] = cells;
        const candidate = {
          ...arrow,
          cells,
          direction: (head.x > tail.x
            ? "right"
            : head.x < tail.x
              ? "left"
              : head.y > tail.y
                ? "down"
                : "up") as Direction,
        };
        if (
          canExit(
            {
              ...remaining,
              arrows: arrows.map((a) => (a.id === arrow.id ? candidate : a)),
            },
            arrow.id,
          )
        )
          choices.push(candidate);
      }
    }
    if (!choices.length) throw new Error("Invalid garden layout");
    const chosen = choices[Math.floor(random() * choices.length)];
    arrows[chosen.id] = chosen;
    remaining = { ...remaining, cleared: [...remaining.cleared, chosen.id] };
  }
  return { size, arrows, cleared: [] };
}
