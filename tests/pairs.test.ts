import { test } from "node:test";
import assert from "node:assert/strict";
import { newPairs, flipCard, closeTurn } from "../src/games/pairs/rules.ts";
test("a new garden has six pairs and shuffle preserves every symbol", () => {
  const state = newPairs(() => 0);
  assert.equal(state.deck.length, 12);
  for (const s of new Set(state.deck))
    assert.equal(state.deck.filter((v) => v === s).length, 2);
});
test("matching cards stay revealed, count one turn and cannot be selected twice", () => {
  let state = newPairs(() => 0);
  const a = 0,
    b = state.deck.findIndex((v, i) => i !== a && v === state.deck[a]);
  state = flipCard(state, a);
  assert.equal(flipCard(state, a), state);
  state = flipCard(state, b);
  assert.equal(state.moves, 1);
  assert.deepEqual(state.matched, [a, b]);
  assert.equal(flipCard(state, a), state);
});
test("mismatches lock a third selection until the turn closes", () => {
  let state = newPairs(() => 0);
  const b = state.deck.findIndex((v) => v !== state.deck[0]);
  state = flipCard(flipCard(state, 0), b);
  assert.equal(state.open.length, 2);
  assert.equal(flipCard(state, 11), state);
  assert.equal(closeTurn(state).open.length, 0);
});
