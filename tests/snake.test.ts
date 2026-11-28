import { test } from "node:test";
import assert from "node:assert/strict";
import {
  stepSnake,
  spawnFood,
  canTurn,
  type SnakeState,
} from "../src/games/snake/rules.ts";
const base: SnakeState = {
  body: [
    { x: 3, y: 2 },
    { x: 2, y: 2 },
    { x: 1, y: 2 },
  ],
  food: { x: 4, y: 2 },
  direction: "right",
  score: 0,
  over: false,
  won: false,
};
test("snake eats, grows and spawns food off its body", () => {
  const next = stepSnake(base, "right", () => 0);
  assert.equal(next.body.length, 4);
  assert.equal(next.score, 1);
  assert.ok(
    !next.body.some((p) => p.x === next.food?.x && p.y === next.food?.y),
  );
  assert.equal(base.body.length, 3);
});
test("reversals are ignored and wall collisions end a run", () => {
  assert.equal(canTurn("right", "left"), false);
  assert.equal(stepSnake(base, "left").body[0].x, 4);
  assert.equal(
    stepSnake({ ...base, body: [{ x: 11, y: 2 }] }, "right").over,
    true,
  );
});
test("snake can enter a vacated tail cell but not another body cell", () => {
  const state: SnakeState = {
    ...base,
    food: { x: 8, y: 8 },
    body: [
      { x: 2, y: 2 },
      { x: 2, y: 3 },
      { x: 1, y: 3 },
      { x: 1, y: 2 },
    ],
    direction: "up",
  };
  assert.equal(stepSnake(state, "left").over, false);
  assert.equal(stepSnake({ ...state, direction: "right" }, "down").over, true);
});
test("a full grid finishes without an endless food loop", () => {
  const body = Array.from({ length: 144 }, (_, i) => ({
    x: i % 12,
    y: Math.floor(i / 12),
  }));
  assert.equal(spawnFood(body), null);
});
