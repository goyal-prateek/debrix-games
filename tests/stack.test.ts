import { test } from "node:test";
import assert from "node:assert/strict";
import { placeBlock, advance } from "../src/games/stack/rules.ts";
test("stack drops preserve overlap and trim overhang on either side", () => {
  assert.deepEqual(placeBlock({ x: 60, width: 200 }, 80), {
    x: 80,
    width: 180,
    offcut: { x: 260, width: 20 },
    perfect: false,
    missed: false,
  });
  assert.deepEqual(placeBlock({ x: 60, width: 200 }, 40), {
    x: 60,
    width: 180,
    offcut: { x: 40, width: 20 },
    perfect: false,
    missed: false,
  });
});
test("near-perfect drops snap but misses never score", () => {
  assert.equal(placeBlock({ x: 60, width: 200 }, 62).perfect, true);
  assert.equal(placeBlock({ x: 60, width: 200 }, 62).offcut, null);
  assert.equal(placeBlock({ x: 60, width: 200 }, 260).offcut, null);
  assert.equal(placeBlock({ x: 60, width: 200 }, 260).missed, true);
  assert.equal(placeBlock({ x: 60, width: 200 }, -140).missed, true);
});
test("movement bounces at scene boundaries and caps elapsed time", () => {
  const step = advance(119, 1, 100, 0.02, 120);
  assert.equal(step.direction, -1);
  assert.ok(step.x <= 120);
  assert.ok(advance(0, 1, 100, 100, 120).x <= 5);
});
