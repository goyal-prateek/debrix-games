export type Block = { x: number; width: number };
export function placeBlock(previous: Block, incomingX: number) {
  const perfect = Math.abs(previous.x - incomingX) <= 3;
  const x = perfect ? previous.x : Math.max(previous.x, incomingX);
  const width = perfect
    ? previous.width
    : Math.max(
        0,
        Math.min(previous.x + previous.width, incomingX + previous.width) - x,
      );
  const offcut =
    width > 0 && width < previous.width
      ? {
          x: incomingX < x ? incomingX : x + width,
          width: previous.width - width,
        }
      : null;
  return { x, width, perfect, missed: width <= 0, offcut };
}
export function advance(
  x: number,
  direction: number,
  speed: number,
  elapsed: number,
  max: number,
) {
  let next = x + direction * speed * Math.min(0.05, Math.max(0, elapsed));
  let dir = direction;
  if (next > max) {
    next = max - (next - max);
    dir = -1;
  }
  if (next < 0) {
    next = -next;
    dir = 1;
  }
  return { x: Math.max(0, Math.min(max, next)), direction: dir };
}
