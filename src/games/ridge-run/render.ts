import type { Plank } from './bridge';
import { CHUNK_LENGTH, type BridgeSpan } from './terrain';
import { CHASSIS, WHEEL_RADIUS, pose, type Pose, type Simulation } from './physics';

export type Camera = { x: number; y: number; span: number; widthSpan: number };
const paletteNames = ['sky', 'cloud', 'sun', 'distant', 'ridge', 'hill', 'tree', 'ground', 'strata', 'road',
  'grass', 'ink', 'car', 'trim', 'glass', 'metal', 'tire', 'skin', 'helmet'] as const;
export type Palette = Record<typeof paletteNames[number], string>;
export function readPalette(canvas: HTMLCanvasElement): Palette {
  const style = getComputedStyle(canvas);
  return Object.fromEntries(paletteNames.map(name => [name, style.getPropertyValue(`--ridge-${name}`).trim()])) as Palette;
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
  ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
}

function backdrop(ctx: CanvasRenderingContext2D, width: number, height: number, camera: Camera, scale: number, c: Palette, reduced: boolean) {
  ctx.fillStyle = c.sky; ctx.fillRect(0, 0, width, height);
  circle(ctx, width * 0.79, height * 0.22, Math.min(width * 0.065, height * 0.12), c.sun);
  // Position-driven decoration freezes on pause and retraces when backtracking.
  const travel = reduced ? 0 : camera.x * scale;
  const rise = reduced ? 0 : Math.max(-height * 0.03, Math.min(height * 0.03, camera.y * scale * 0.05));
  const cloudOffset = travel * 0.07;
  for (let i = Math.floor(cloudOffset / 230) - 1; i < (cloudOffset + width) / 230 + 1; i++) {
    const x = i * 230 - cloudOffset + 60;
    const y = height * (i % 2 === 0 ? 0.18 : 0.3);
    ctx.fillStyle = c.cloud;
    ctx.beginPath(); ctx.ellipse(x, y, 35, 7, 0, 0, Math.PI * 2); ctx.fill();
    circle(ctx, x - 12, y - 5, 9, c.cloud); circle(ctx, x + 3, y - 9, 13, c.cloud);
  }
  for (const layer of [
    { color: c.distant, depth: 0.16, baseline: 0.51, amplitude: 0.17, wavelength: 220 },
    { color: c.ridge, depth: 0.3, baseline: 0.64, amplitude: 0.13, wavelength: 165 },
    { color: c.hill, depth: 0.47, baseline: 0.77, amplitude: 0.07, wavelength: 130 },
  ]) {
    ctx.beginPath(); ctx.moveTo(-12, height);
    for (let x = -12; x <= width + 12; x += 12) {
      const at = (x + travel * layer.depth) / (layer.wavelength * (width < 600 ? 0.65 : 1));
      const ridge = Math.sin(at) * 0.65 + Math.sin(at * 1.93 + 2) * 0.35;
      ctx.lineTo(x, height * (layer.baseline + ridge * layer.amplitude) + rise);
    }
    ctx.lineTo(width + 12, height); ctx.closePath(); ctx.fillStyle = layer.color; ctx.fill();
  }
  // Trees stay behind the course, never in the driving corridor.
  const treeOffset = travel * 0.52;
  for (let i = Math.floor(treeOffset / 140) - 1; i < (treeOffset + width) / 140 + 1; i++) {
    const x = i * 140 - treeOffset + 30;
    const base = height * 0.79 + rise;
    const size = Math.min(40, height * 0.15) * (0.85 + Math.sin(i * 3) * 0.2);
    ctx.fillStyle = c.tree;
    ctx.fillRect(x - 1.5, base - size * 0.4, 3, size * 0.4);
    for (let tier = 0; tier < 3; tier++) {
      const y = base - size + tier * size * 0.23;
      const half = size * (0.2 + tier * 0.07);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + half, y + size * 0.43);
      ctx.lineTo(x - half, y + size * 0.43); ctx.closePath(); ctx.fill();
    }
  }
}

function buggy(ctx: CanvasRenderingContext2D, car: Pose, wheels: Pose[], sim: Simulation, scale: number, sx: (x: number) => number, sy: (y: number) => number, c: Palette, reduced: boolean) {
  ctx.strokeStyle = c.metal; ctx.lineWidth = Math.max(2, scale * 0.07);
  wheels.forEach((wheel, i) => {
    const x = i ? 1 : -1;
    ctx.beginPath(); ctx.moveTo(sx(car.x + x * Math.cos(car.angle)), sy(car.y + x * Math.sin(car.angle)));
    ctx.lineTo(sx(wheel.x), sy(wheel.y)); ctx.stroke();
  });
  ctx.save(); ctx.translate(sx(car.x), sy(car.y)); ctx.rotate(-car.angle); ctx.scale(scale, -scale);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath(); CHASSIS.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
  ctx.closePath(); ctx.fillStyle = c.car; ctx.fill(); ctx.lineWidth = 0.045; ctx.strokeStyle = c.ink; ctx.stroke();
  // Cabin, helmet and cage stay inside the physical roof silhouette.
  ctx.beginPath(); ctx.moveTo(-0.97, 0.19); ctx.lineTo(-0.64, 0.56); ctx.lineTo(0.39, 0.56);
  ctx.lineTo(1.02, 0.19); ctx.closePath(); ctx.fillStyle = c.glass; ctx.fill();
  const bob = reduced ? 0 : Math.max(-0.025, Math.min(0.025, sim.chassis.getLinearVelocity().y * 0.006));
  ctx.save(); ctx.translate(-0.15, bob);
  ctx.fillStyle = c.ink; ctx.fillRect(-0.25, 0.16, 0.14, 0.24);
  ctx.fillStyle = c.tree; ctx.fillRect(-0.19, 0.17, 0.32, 0.2);
  ctx.strokeStyle = c.trim; ctx.lineWidth = 0.07;
  ctx.beginPath(); ctx.moveTo(-0.02, 0.29); ctx.lineTo(0.27, 0.2); ctx.stroke();
  ctx.strokeStyle = c.ink; ctx.lineWidth = 0.035;
  ctx.beginPath(); ctx.arc(0.29, 0.21, 0.075, 0, Math.PI * 2); ctx.stroke();
  circle(ctx, 0.02, 0.41, 0.17, c.helmet);
  circle(ctx, 0.09, 0.37, 0.1, c.skin);
  ctx.strokeStyle = c.ink; ctx.lineWidth = 0.07;
  ctx.beginPath(); ctx.moveTo(-0.01, 0.42); ctx.lineTo(0.18, 0.42); ctx.stroke();
  ctx.strokeStyle = c.trim; ctx.lineWidth = 0.025;
  ctx.beginPath(); ctx.moveTo(0.04, 0.44); ctx.lineTo(0.11, 0.44); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = c.trim; ctx.lineWidth = 0.065;
  ctx.beginPath(); ctx.moveTo(-0.98, 0.19); ctx.lineTo(-0.64, 0.6); ctx.lineTo(0.4, 0.6); ctx.lineTo(1.06, 0.19); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0.4, 0.58); ctx.lineTo(0.42, 0.18); ctx.stroke();
  ctx.fillStyle = c.trim; ctx.fillRect(-1.1, -0.025, 2.2, 0.075);
  ctx.fillStyle = c.ink; ctx.fillRect(-1.3, -0.19, 2.6, 0.09);
  ctx.fillStyle = c.trim; ctx.fillRect(1.09, 0.06, 0.13, 0.1);
  circle(ctx, -0.48, 0.075, 0.16, c.trim);
  ctx.save(); ctx.translate(-0.48, 0.075); ctx.scale(1, -1);
  ctx.fillStyle = c.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 0.18px sans-serif'; ctx.fillText('07', 0, 0.01); ctx.restore();
  ctx.restore();
  for (const wheel of wheels) {
    ctx.save(); ctx.translate(sx(wheel.x), sy(wheel.y)); ctx.rotate(-wheel.angle); ctx.scale(scale, scale);
    circle(ctx, 0, 0, WHEEL_RADIUS, c.tire);
    ctx.strokeStyle = c.metal; ctx.lineWidth = 0.035;
    for (let spoke = 0; spoke < 8; spoke++) {
      const angle = spoke * Math.PI / 4;
      ctx.beginPath(); ctx.moveTo(Math.cos(angle) * 0.35, Math.sin(angle) * 0.35);
      ctx.lineTo(Math.cos(angle + 0.16) * 0.4, Math.sin(angle + 0.16) * 0.4); ctx.stroke();
    }
    circle(ctx, 0, 0, 0.25, c.metal); circle(ctx, 0, 0, 0.16, c.trim);
    ctx.strokeStyle = c.tire; ctx.lineWidth = 0.04;
    ctx.beginPath(); ctx.moveTo(-0.22, 0); ctx.lineTo(0.22, 0); ctx.moveTo(0, -0.22); ctx.lineTo(0, 0.22); ctx.stroke();
    circle(ctx, 0, 0, 0.055, c.tire); ctx.restore();
  }
}

function drawBridge(ctx: CanvasRenderingContext2D, span: BridgeSpan, planks: Plank[], origin: number, alpha: number,
  scale: number, sx: (x: number) => number, sy: (y: number) => number, c: Palette) {
  const deck = planks.map(plank => {
    const current = pose(plank.body, origin); const previous = plank.previous;
    return { ...plank, x: previous.x + (current.x - previous.x) * alpha,
      y: previous.y + (current.y - previous.y) * alpha, angle: previous.angle + (current.angle - previous.angle) * alpha };
  });
  ctx.strokeStyle = c.strata; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(sx(span.start), sy(1.6));
  for (const plank of deck) ctx.lineTo(sx(plank.x), sy(plank.y + 1.15));
  ctx.lineTo(sx(span.end), sy(1.6)); ctx.stroke();
  deck.forEach((plank, i) => {
    if (i % 2) return;
    ctx.beginPath(); ctx.moveTo(sx(plank.x), sy(plank.y + 1.15)); ctx.lineTo(sx(plank.x), sy(plank.y + 0.1)); ctx.stroke();
  });
  ctx.lineWidth = Math.max(3, scale * 0.1); ctx.strokeStyle = c.ink;
  for (const x of [span.start, span.end]) {
    ctx.beginPath(); ctx.moveTo(sx(x), sy(-0.2)); ctx.lineTo(sx(x), sy(1.8)); ctx.stroke();
  }
  for (const [i, plank] of deck.entries()) {
    ctx.save(); ctx.translate(sx(plank.x), sy(plank.y)); ctx.rotate(-plank.angle); ctx.scale(scale, -scale);
    ctx.fillStyle = i % 2 ? c.road : c.ground; ctx.strokeStyle = c.ink; ctx.lineWidth = 0.035;
    ctx.fillRect(-plank.halfLength, -0.1, plank.halfLength * 2, 0.2);
    ctx.strokeRect(-plank.halfLength, -0.1, plank.halfLength * 2, 0.2); ctx.restore();
  }
}

export function drawScene(canvas: HTMLCanvasElement, sim: Simulation, camera: Camera, alpha: number, colors: Palette, reducedMotion = false, exportSize?: { width: number; height: number }) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const width = exportSize?.width ?? canvas.clientWidth;
  const height = exportSize?.height ?? canvas.clientHeight;
  if (!width || !height) return;
  const ratio = exportSize ? 1 : Math.min(devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
    canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
  }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  const scale = Math.min(width / camera.widthSpan, height / camera.span);
  const sx = (x: number) => width * 0.3 + (x - camera.x) * scale;
  const sy = (y: number) => height * 0.7 - (y - camera.y) * scale;
  backdrop(ctx, width, height, camera, scale, colors, reducedMotion);
  const bridges = [...sim.chunks.values()].filter(chunk => chunk.bridge);
  const inRavine = (x: number) => bridges.some(chunk => x > chunk.bridge!.start && x < chunk.bridge!.end);
  const road = new Path2D(); let connected = false;
  for (const p of sim.terrain) {
    if (inRavine(p.x)) { connected = false; continue; }
    if (connected) road.lineTo(sx(p.x), sy(p.y)); else road.moveTo(sx(p.x), sy(p.y));
    connected = true;
  }
  const surface = new Path2D();
  sim.terrain.forEach((p, i) => i ? surface.lineTo(sx(p.x), sy(p.y)) : surface.moveTo(sx(p.x), sy(p.y)));
  const earth = new Path2D(surface);
  earth.lineTo(sx(sim.terrain.at(-1)!.x), height + 100); earth.lineTo(sx(sim.terrain[0].x), height + 100); earth.closePath();
  ctx.fillStyle = colors.ground; ctx.fill(earth);
  ctx.save(); ctx.clip(earth);
  ctx.strokeStyle = colors.strata; ctx.lineWidth = 1;
  for (let x = Math.floor((camera.x - 20) / 3) * 3; x < camera.x + 35; x += 3) {
    const ground = sim.terrain.find(p => p.x >= x)?.y ?? 0;
    for (const depth of [0.9, 2.1, 3.8]) {
      const y = sy(ground - depth - Math.sin(x) * 0.15);
      ctx.beginPath(); ctx.moveTo(sx(x), y); ctx.lineTo(sx(x + 0.5), y + 2); ctx.stroke();
    }
  }
  // Both bands are clipped below the physics surface so tires never appear to float.
  ctx.strokeStyle = colors.grass; ctx.lineWidth = Math.max(12, scale * 0.8); ctx.stroke(road);
  ctx.strokeStyle = colors.road; ctx.lineWidth = Math.max(7, scale * 0.42); ctx.stroke(road);
  ctx.restore();
  ctx.strokeStyle = colors.ink; ctx.lineWidth = 1.4; ctx.stroke(surface);
  ctx.font = 'bold 10px sans-serif'; ctx.textBaseline = 'middle';
  const markers = Array.from({ length: 3 }, (_, i) => (Math.floor(camera.x / 100) + i) * 100).filter(x => x > 0 && !inRavine(x)).map(x => ({ x, label: `${x} m` }));
  markers.push(...bridges.map(chunk => ({ x: chunk.bridge!.start - 8, label: 'BRIDGE' })));
  markers.push(...[...sim.chunks.values()].filter(chunk => chunk.kind === 'jump').map(chunk => ({ x: chunk.index * CHUNK_LENGTH + 4, label: 'JUMP' })));
  for (const { x, label } of markers) {
    if (sx(x) < -80 || sx(x) > width + 20) continue;
    const ground = sim.terrain.find(p => p.x >= x)?.y ?? 0;
    const y = sy(ground); const signWidth = ctx.measureText(label).width + 12;
    ctx.strokeStyle = colors.ink; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(sx(x), y); ctx.lineTo(sx(x), y - 32); ctx.stroke();
    ctx.fillStyle = colors.trim; ctx.fillRect(sx(x) - 3, y - 36, signWidth, 18);
    ctx.strokeRect(sx(x) - 3, y - 36, signWidth, 18);
    ctx.fillStyle = colors.ink; ctx.fillText(label, sx(x) + 3, y - 26);
  }
  for (const chunk of bridges) drawBridge(ctx, chunk.bridge!, chunk.planks, sim.origin, alpha, scale, sx, sy, colors);
  for (const chunk of sim.chunks.values()) {
    if (chunk.collected || sx(chunk.fuel.x) < -25 || sx(chunk.fuel.x) > width + 25) continue;
    ctx.save(); ctx.translate(sx(chunk.fuel.x), sy(chunk.fuel.y)); ctx.scale(scale, scale);
    circle(ctx, 0, 0, 0.63, colors.trim);
    ctx.fillStyle = colors.car; ctx.strokeStyle = colors.ink; ctx.lineWidth = 0.045; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-0.28, -0.3); ctx.lineTo(-0.08, -0.43); ctx.lineTo(0.16, -0.43);
    ctx.lineTo(0.3, -0.23); ctx.lineTo(0.3, 0.35); ctx.lineTo(-0.28, 0.35); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = colors.trim; ctx.lineWidth = 0.08;
    ctx.strokeRect(-0.09, -0.29, 0.18, 0.1);
    ctx.beginPath(); ctx.moveTo(-0.13, 0); ctx.lineTo(0.14, 0.2); ctx.moveTo(0.14, 0); ctx.lineTo(-0.13, 0.2); ctx.stroke();
    ctx.restore();
  }
  const poses = [sim.chassis, ...sim.wheels].map((body, i): Pose => {
    const current = pose(body, sim.origin); const prev = sim.previous[i];
    return { x: prev.x + (current.x - prev.x) * alpha, y: prev.y + (current.y - prev.y) * alpha,
      angle: prev.angle + (current.angle - prev.angle) * alpha };
  });
  buggy(ctx, poses[0], poses.slice(1), sim, scale, sx, sy, colors, reducedMotion);
}
