export type Point = { x: number; y: number };
export type Hazard = Point & {
  vx: number;
  vy: number;
  warning: number;
  age: number;
  id: number;
};
export type Dodge = {
  player: Point;
  hazards: Hazard[];
  time: number;
  nextSpawn: number;
  seed: number;
  wave: number;
  over: boolean;
};
export function createDodge(): Dodge {
  return {
    player: { x: 160, y: 160 },
    hazards: [],
    time: 0,
    nextSpawn: 0.7,
    seed: 7183,
    wave: 0,
    over: false,
  };
}
export function clampPlayer(p: Point): Point {
  const dx = p.x - 160,
    dy = p.y - 160,
    length = Math.hypot(dx, dy),
    scale = Math.min(1, 134 / (length || 1));
  return { x: 160 + dx * scale, y: 160 + dy * scale };
}
function segmentDistance(a: Point, b: Point) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    squared = dx * dx + dy * dy;
  const t = squared
    ? Math.max(0, Math.min(1, -(a.x * dx + a.y * dy) / squared))
    : 0;
  return Math.hypot(a.x + dx * t, a.y + dy * t);
}
export function advanceDodge(
  state: Dodge,
  elapsed: number,
  target: Point | null,
): Dodge {
  if (state.over) return state;
  const bounded = Number.isFinite(elapsed)
    ? Math.max(0, Math.min(0.05, elapsed))
    : 0;
  if (!bounded) return state;
  let next = {
    ...state,
    player: { ...state.player },
    hazards: state.hazards.map((h) => ({ ...h })),
  };
  const steps = Math.ceil(bounded * 120),
    dt = bounded / steps;
  for (let i = 0; i < steps; i++) {
    const oldPlayer = next.player;
    if (target) {
      const destination = clampPlayer(target),
        dx = destination.x - oldPlayer.x,
        dy = destination.y - oldPlayer.y;
      const scale = Math.min(1, (600 * dt) / (Math.hypot(dx, dy) || 1));
      next.player = clampPlayer({
        x: oldPlayer.x + dx * scale,
        y: oldPlayer.y + dy * scale,
      });
    }
    next.time += dt;
    next.nextSpawn -= dt;
    if (next.nextSpawn <= 0 && next.hazards.length < 12) {
      next.seed = (Math.imul(next.seed, 1664525) + 1013904223) >>> 0;
      const angle = (next.seed / 4294967296) * Math.PI * 2;
      const x = 160 + Math.cos(angle) * 170,
        y = 160 + Math.sin(angle) * 170;
      const dx = next.player.x - x,
        dy = next.player.y - y,
        speed = Math.min(140, 70 + next.time * 1.5),
        length = Math.hypot(dx, dy);
      next.hazards.push({
        x,
        y,
        vx: (dx / length) * speed,
        vy: (dy / length) * speed,
        warning: 0.65,
        age: 0,
        id: next.wave++,
      });
      next.nextSpawn = Math.max(0.55, 1.1 - next.time * 0.008);
    }
    for (const hazard of next.hazards) {
      hazard.age += dt;
      if (hazard.warning > 0) {
        hazard.warning = Math.max(0, hazard.warning - dt);
        continue;
      }
      const before = { x: oldPlayer.x - hazard.x, y: oldPlayer.y - hazard.y };
      hazard.x += hazard.vx * dt;
      hazard.y += hazard.vy * dt;
      const after = {
        x: next.player.x - hazard.x,
        y: next.player.y - hazard.y,
      };
      if (segmentDistance(before, after) <= 17) next.over = true;
    }
    next.hazards = next.hazards.filter(
      (h) => h.age < 6 && Math.hypot(h.x - 160, h.y - 160) < 195,
    );
    if (next.over) break;
  }
  return next;
}
