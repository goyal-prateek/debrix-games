import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createDodge,
  advanceDodge,
  clampPlayer,
  type Dodge,
} from "../src/games/dodge/rules.ts";

test("warnings precede armed hazards and a stationary player eventually collides", () => {
  let state = createDodge();
  for (let i = 0; i < 16; i++) state = advanceDodge(state, 0.05, null);
  assert.ok(state.hazards.length > 0);
  assert.ok(state.hazards.every((h) => h.warning > 0));
  assert.equal(state.over, false);
  for (let i = 0; i < 200 && !state.over; i++)
    state = advanceDodge(state, 0.05, null);
  assert.ok(state.over);
  assert.ok(state.time > 2);
  assert.equal(advanceDodge(state, 0.05, { x: 30, y: 30 }), state);
});
test("swept collision detects crossing while warnings cannot hit", () => {
  const base = createDodge();
  const hazard = { x: 160, y: 160, vx: 0, vy: 0, warning: 0, age: 0, id: 0 };
  const crossing: Dodge = {
    ...base,
    player: { x: 145, y: 160 },
    hazards: [hazard],
  };
  assert.ok(advanceDodge(crossing, 0.05, { x: 230, y: 160 }).over);
  assert.equal(
    advanceDodge(
      { ...crossing, hazards: [{ ...hazard, warning: 1 }] },
      0.05,
      null,
    ).over,
    false,
  );
});
test("circle clamp, bounded elapsed time, deterministic waves and finite positions", () => {
  const p = clampPlayer({ x: 999, y: -200 });
  assert.ok(Math.hypot(p.x - 160, p.y - 160) <= 134.00001);
  assert.deepEqual(
    advanceDodge(createDodge(), 999, null),
    advanceDodge(createDodge(), 0.05, null),
  );
  let a = createDodge(),
    b = createDodge();
  for (let i = 0; i < 5000; i++) {
    const target = {
      x: 160 + Math.cos(i / 20) * 130,
      y: 160 + Math.sin(i / 20) * 130,
    };
    a = advanceDodge({ ...a, over: false }, 0.016, target);
    b = advanceDodge({ ...b, over: false }, 0.016, target);
    assert.ok(a.hazards.length <= 12);
    assert.ok(Number.isFinite(a.player.x + a.player.y + a.time));
  }
  assert.deepEqual(a, b);
  assert.ok(a.time > 50);
  assert.ok(a.wave > 40);
  assert.equal(advanceDodge(createDodge(), NaN, null).time, 0);
});
