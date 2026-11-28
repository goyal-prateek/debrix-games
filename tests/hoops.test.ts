import { test } from "node:test";
import assert from "node:assert/strict";
import {
  launch,
  advanceShot,
  shotForAim,
  aimFromDrag,
  type Shot,
} from "../src/games/hoops/rules.ts";
test("default aimed shot reaches the basket once while ascending crossings do not score", () => {
  let shot = launch(shotForAim(75));
  for (let i = 0; i < 600 && shot.status === "flying"; i++)
    shot = advanceShot(shot, 1 / 120, 235);
  assert.equal(shot.status, "basket");
  assert.equal(advanceShot(shot, 1, 235), shot);
  const up: Shot = {
    x: 235,
    y: 114,
    vx: 0,
    vy: -500,
    time: 0,
    status: "flying",
  };
  assert.equal(advanceShot(up, 1 / 120, 235).status, "flying");
});
test("rim collisions bounce, slow/expired shots miss, and long frame gaps are capped", () => {
  const rim: Shot = {
    x: 211,
    y: 80,
    vx: 0,
    vy: 250,
    time: 0,
    status: "flying",
  };
  let ball = rim;
  for (let i = 0; i < 20 && ball.vy >= 0; i++)
    ball = advanceShot(ball, 1 / 120, 235);
  assert.ok(ball.vy < 0);
  assert.equal(advanceShot({ ...rim, time: 5 }, 0.02, 235).status, "miss");
  const a = advanceShot(launch({ vx: 100, vy: -300 }), 100, 235),
    b = advanceShot(launch({ vx: 100, vy: -300 }), 0.05, 235);
  assert.deepEqual(a, b);
  assert.ok(Number.isFinite(a.x) && Number.isFinite(a.y));
});
test("drag aiming clamps power and ignores tiny or downward accidental gestures", () => {
  assert.equal(aimFromDrag({ x: 80, y: 261 }), null);
  assert.equal(aimFromDrag({ x: 80, y: 300 }), null);
  const aim = aimFromDrag({ x: 120, y: 120 })!;
  assert.ok(aim.vx > 0 && aim.vy < 0);
  assert.ok(Math.hypot(aim.vx, aim.vy) <= 660);
});

test("a ball clipping the rim does not count as a clean basket", () => {
  const shot: Shot = {
    x: 248,
    y: 109,
    vx: 0,
    vy: 300,
    time: 0,
    status: "flying",
  };
  assert.notEqual(advanceShot(shot, 1 / 120, 235).status, "basket");
});
