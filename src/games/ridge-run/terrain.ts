import type { Vec2Value } from 'planck';

export const CHUNK_LENGTH = 48;
export type BridgeSpan = { start: number; end: number; sag: number };
export const isBridgeChunk = (index: number) => index >= 3 && index % 5 === 3;

function variation(index: number, seed: number) {
  let value = (seed ^ Math.imul(index, 0x45d9f3b)) >>> 0;
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  return ((value ^ (value >>> 16)) >>> 0) / 0x100000000;
}
function hill(x: number, start: number, length: number, height: number) {
  if (x <= start || x >= start + length) return 0;
  return height * (1 - Math.cos((x - start) / length * Math.PI * 2)) / 2;
}
function rise(t: number) { return (1 - Math.cos(Math.max(0, Math.min(1, t)) * Math.PI)) / 2; }

export function heightAt(x: number, seed: number): number {
  const index = Math.floor(x / CHUNK_LENGTH);
  const local = x - index * CHUNK_LENGTH;
  if (index < 0) return 0;
  if (index === 0) return hill(local, 18, 20, 1.1);
  if (isBridgeChunk(index)) {
    if (local <= 12 || local >= 30) return 0;
    return -7 * Math.min(1, (local - 12) / 0.5, (30 - local) / 0.5);
  }
  const difficulty = Math.min(1, Math.max(0, (index - 1) / 8));
  if (index % 5 === 1) {
    const height = 2.9 + difficulty * 0.9;
    return height * (rise((local - 8) / 12) - rise((local - 20) / 17));
  }
  const random = variation(index, seed);
  if (index === 2 || random > 0.6) {
    return hill(local, 6, 12, 0.85 + difficulty * 0.55) + hill(local, 23, 14, 1.35 + difficulty * 0.65);
  }
  return hill(local, 8, 22 + random * 4, 2.2 + difficulty * 2.2);
}

export function createTerrainChunk(index: number, seed: number) {
  const start = index * CHUNK_LENGTH;
  const points: Vec2Value[] = Array.from({ length: CHUNK_LENGTH * 2 + 1 }, (_, i) => {
    const x = start + i / 2; return { x, y: heightAt(x, seed) };
  });
  const bridge: BridgeSpan | undefined = isBridgeChunk(index) ? { start: start + 12, end: start + 30, sag: 2 } : undefined;
  return { index, points, difficulty: Math.min(1, Math.max(0, (index - 1) / 8)), bridge,
    kind: bridge ? 'bridge' : index % 5 === 1 ? 'jump' : 'hills', fuel: { x: start + 45, y: 1.05 } };
}
