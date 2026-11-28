export type Point = { x: number; y: number };
export type Velocity = { vx: number; vy: number };
export type Shot = Point &
  Velocity & { time: number; status: "flying" | "basket" | "miss" };
export const BALL = { x: 80, y: 262, radius: 10 };
export const RIM_Y = 110;
export function shotForAim(angle: number): Velocity {
  const radians =
    (Math.min(85, Math.max(40, Number.isFinite(angle) ? angle : 75)) *
      Math.PI) /
    180;
  return { vx: Math.cos(radians) * 540, vy: -Math.sin(radians) * 540 };
}
export function aimFromDrag(point: Point): Velocity | null {
  if (
    !Number.isFinite(point.x) ||
    !Number.isFinite(point.y) ||
    point.y > BALL.y - 12
  )
    return null;
  const dx = point.x - BALL.x,
    dy = point.y - BALL.y,
    length = Math.hypot(dx, dy);
  if (length < 12) return null;
  const power = Math.min(660, Math.max(250, length * 4));
  return { vx: (dx / length) * power, vy: (dy / length) * power };
}
export const launch = (velocity: Velocity): Shot => ({
  x: BALL.x,
  y: BALL.y,
  ...velocity,
  time: 0,
  status: "flying",
});
export function advanceShot(
  previous: Shot,
  elapsed: number,
  hoopX: number,
): Shot {
  if (previous.status !== "flying") return previous;
  const duration = Math.max(
    0,
    Math.min(0.05, Number.isFinite(elapsed) ? elapsed : 0),
  );
  const count = Math.max(1, Math.ceil(duration * 120)),
    dt = duration / count;
  let ball = { ...previous };
  for (let i = 0; i < count; i++) {
    const before = { ...ball };
    ball.vy += 700 * dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.time += dt;
    if (ball.vy > 0 && before.y < RIM_Y && ball.y >= RIM_Y) {
      const t = (RIM_Y - before.y) / (ball.y - before.y),
        x = before.x + (ball.x - before.x) * t;
      if (Math.abs(x - hoopX) < 11) {
        ball.status = "basket";
        return ball;
      }
    }
    for (const rim of [hoopX - 25, hoopX + 25]) {
      const dx = ball.x - rim,
        dy = ball.y - RIM_Y,
        d = Math.hypot(dx, dy);
      if (d < 14) {
        const nx = d ? dx / d : 0,
          ny = d ? dy / d : -1,
          dot = ball.vx * nx + ball.vy * ny;
        ball.x = rim + nx * 14;
        ball.y = RIM_Y + ny * 14;
        if (dot < 0) {
          ball.vx -= 1.65 * dot * nx;
          ball.vy -= 1.65 * dot * ny;
        }
      }
    }
    const board = hoopX + 33;
    if (ball.y > 35 && ball.y < 125 && Math.abs(ball.x - board) < 13) {
      const left = before.x < board;
      ball.x = board + (left ? -13 : 13);
      if ((left && ball.vx > 0) || (!left && ball.vx < 0)) ball.vx *= -0.72;
    }
    if (ball.x < 10) {
      ball.x = 10;
      ball.vx = Math.abs(ball.vx) * 0.65;
    }
    if (ball.x > 310) {
      ball.x = 310;
      ball.vx = -Math.abs(ball.vx) * 0.65;
    }
    if (ball.y < 10) {
      ball.y = 10;
      ball.vy = Math.abs(ball.vy) * 0.65;
    }
    if (ball.y > 332 || ball.time >= 4) {
      ball.status = "miss";
      return ball;
    }
  }
  return ball;
}
export function preview(velocity: Velocity, hoopX = 235): Point[] {
  let ball = launch(velocity);
  const points: Point[] = [];
  for (let i = 0; i < 18 && ball.status === "flying"; i++) {
    points.push({ x: ball.x, y: ball.y });
    ball = advanceShot(ball, 0.05, hoopX);
  }
  return points;
}
