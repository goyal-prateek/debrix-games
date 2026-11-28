import { test } from "node:test";
import assert from "node:assert/strict";
import {
  newGrove,
  placePiece,
  fits,
  hasMoves,
  SHAPES,
  type Grove,
} from "../src/games/grove/rules.ts";
test("placement rejects overlaps and edges without using an offer or changing score", () => {
  const s = newGrove(() => 0);
  assert.equal(placePiece(s, 0, -1, 0), s);
  assert.equal(placePiece(s, 0, 8, 0), s);
  const next = placePiece(s, 0, 0, 0);
  assert.equal(next.score, 1);
  assert.equal(next.offers[0], null);
  assert.equal(placePiece(next, 1, 0, 0), next);
  assert.equal(placePiece(next, 0, 1, 0), next);
  assert.equal(fits(s.board, SHAPES[1], 7, 0), false);
});
test("simultaneous rows and columns clear the union once and award exact line points", () => {
  const s = newGrove(() => 0);
  for (let i = 0; i < 8; i++) {
    s.board[i] = 1;
    s.board[i * 8] = 1;
  }
  s.board[0] = 0;
  const next = placePiece(s, 0, 0, 0);
  assert.equal(next.lines, 2);
  assert.equal(next.score, 21);
  assert.equal(next.cleared.length, 15);
  assert.ok(next.board.every((v) => v === 0));
  assert.equal(s.board[1], 1);
});
test("all three offers are consumed before dealing, then available moves are checked", () => {
  let s = newGrove(() => 0);
  for (let i = 0; i < 3; i++) s = placePiece(s, i, i, 0, () => 0);
  assert.deepEqual(s.offers, [0, 0, 0]);
  assert.equal(s.score, 3);
  assert.equal(s.over, false);
  const full: Grove = {
    ...s,
    board: Array(64).fill(1),
    offers: [0, null, null],
  };
  assert.equal(hasMoves(full), false);
  const cross = SHAPES.length - 1;
  const blocked: Grove = {
    ...s,
    board: Array(64).fill(1),
    offers: [cross, cross, cross],
  };
  blocked.board[63] = 0;
  assert.equal(hasMoves(blocked), false);
});
test("three cross pieces can produce a real no-moves run without injected board state", () => {
  let s = newGrove(() => 0.999),
    moves = 0;
  while (!s.over && moves < 50) {
    let moved = false;
    for (let slot = 0; slot < 3 && !moved; slot++)
      for (let row = 0; row < 8 && !moved; row++)
        for (let col = 0; col < 8 && !moved; col++) {
          const next = placePiece(s, slot, col, row, () => 0.999);
          if (next !== s) {
            s = next;
            moved = true;
            moves++;
          }
        }
    assert.ok(moved);
  }
  assert.ok(s.over);
  assert.ok(moves > 2 && moves < 50);
  assert.equal(hasMoves(s), false);
});
