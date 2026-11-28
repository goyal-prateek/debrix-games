import { test } from "node:test";
import assert from "node:assert/strict";
import {
  garden,
  canExit,
  clearArrow,
  hint,
  type Garden,
} from "../src/games/arrows/rules.ts";

test("blocked rays preserve state, valid exits score once, and hints are legal", () => {
  const state: Garden = {
    size: 4,
    arrows: [
      {
        id: 0,
        cells: [
          { x: 0, y: 0 },
          { x: 1, y: 0 },
        ],
        direction: "right",
      },
      {
        id: 1,
        cells: [
          { x: 2, y: 0 },
          { x: 3, y: 0 },
        ],
        direction: "right",
      },
    ],
    cleared: [],
  };
  assert.equal(canExit(state, 0), false);
  assert.equal(clearArrow(state, 0), state);
  assert.equal(hint(state), 1);
  const next = clearArrow(state, 1);
  assert.equal(canExit(next, 0), true);
  assert.equal(clearArrow(next, 1), next);
  assert.deepEqual(clearArrow(next, 0).cleared, [1, 0]);
  assert.equal(hint(clearArrow(next, 0)), null);
});

test("every garden has distinct occupied cells, aligned heads and a complete legal solution", () => {
  const layouts = new Set<string>();
  for (let level = 0; level < 200; level++) {
    let state = garden(level);
    const original = JSON.stringify(state);
    const cells = state.arrows.flatMap((a) =>
      a.cells.map((c) => `${c.x},${c.y}`),
    );
    assert.equal(new Set(cells).size, cells.length);
    assert.ok(
      state.arrows.every((a) =>
        a.cells.every(
          (c) => c.x >= 0 && c.y >= 0 && c.x < state.size && c.y < state.size,
        ),
      ),
    );
    for (const a of state.arrows) {
      const [tail, head] = a.cells;
      assert.ok(
        a.direction === "left"
          ? head.x < tail.x
          : a.direction === "right"
            ? head.x > tail.x
            : a.direction === "up"
              ? head.y < tail.y
              : head.y > tail.y,
      );
    }
    layouts.add(JSON.stringify(state.arrows));
    for (let i = 0; i < state.arrows.length; i++) {
      const id = hint(state);
      assert.notEqual(id, null, `locked garden ${level}`);
      state = clearArrow(state, id!);
    }
    assert.equal(state.cleared.length, state.arrows.length);
    assert.equal(JSON.stringify(garden(level)), original);
  }
  assert.ok(layouts.size > 100);
});
