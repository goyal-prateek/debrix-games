import { test } from "node:test";
import assert from "node:assert/strict";
import { moveBoard, canMove, spawnTile } from "../src/games/merge2048/rules.ts";
const board = (row: number[]) => [...row, ...Array(12).fill(0)];
test("a tile merges once per move, with exact score and no mutation", () => {
  const input = board([2, 2, 2, 2]);
  const result = moveBoard(input, "left");
  assert.deepEqual(result.board, board([4, 4, 0, 0]));
  assert.equal(result.gained, 8);
  assert.equal(input[0], 2);
  assert.deepEqual(
    moveBoard(board([2, 2, 4, 0]), "left").board,
    board([4, 4, 0, 0]),
  );
});
test("directions preserve order and invalid moves do not change the board", () => {
  assert.deepEqual(
    moveBoard(board([2, 2, 4, 0]), "right").board,
    board([0, 0, 4, 4]),
  );
  const vertical = Array(16).fill(0);
  vertical[0] = 2;
  vertical[4] = 2;
  assert.equal(moveBoard(vertical, "up").board[0], 4);
  assert.equal(moveBoard(vertical, "down").board[12], 4);
  assert.equal(moveBoard(board([2, 4, 0, 0]), "left").changed, false);
});
test("game over checks empty cells and both axes", () => {
  const full = [2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2];
  assert.equal(canMove(full), false);
  assert.equal(canMove([...full.slice(0, 15), 0]), true);
  full[1] = 2;
  assert.equal(canMove(full), true);
});
test("spawning fills exactly one empty cell and full boards stay unchanged", () => {
  assert.deepEqual(
    spawnTile(Array(16).fill(0), () => 0),
    board([2, 0, 0, 0]),
  );
  const full = Array(16).fill(2);
  assert.deepEqual(spawnTile(full), full);
});
test("merging two 1024 tiles reaches the goal and awards 2048 points", () => {
  const result = moveBoard(board([1024, 1024, 0, 0]), "left");
  assert.equal(result.board[0], 2048);
  assert.equal(result.gained, 2048);
});

test("merge feedback identifies only destination cells in every direction", () => {
  const input = board([2, 2, 4, 4]);
  assert.deepEqual(moveBoard(input, "left").merged, [0, 1]);
  assert.deepEqual(moveBoard(input, "right").merged, [3, 2]);
  const vertical = Array(16).fill(0);
  vertical[1] = vertical[5] = 1024;
  assert.deepEqual(moveBoard(vertical, "up").merged, [1]);
  assert.deepEqual(moveBoard(vertical, "down").merged, [13]);
  assert.deepEqual(moveBoard(board([2, 4, 0, 0]), "left").merged, []);
});

test("moves retain every source tile and its destination before a merge", () => {
  const input = board([2, 2, 4, 4]);
  assert.deepEqual(moveBoard(input, "left").moves, [
    { from: 0, to: 0, value: 2 },
    { from: 1, to: 0, value: 2 },
    { from: 2, to: 1, value: 4 },
    { from: 3, to: 1, value: 4 },
  ]);
  assert.deepEqual(moveBoard(board([2, 0, 2, 4]), "right").moves, [
    { from: 3, to: 3, value: 4 },
    { from: 2, to: 2, value: 2 },
    { from: 0, to: 2, value: 2 },
  ]);
  const vertical = Array(16).fill(0);
  vertical[0] = vertical[8] = 2;
  assert.deepEqual(moveBoard(vertical, "down").moves, [
    { from: 8, to: 12, value: 2 },
    { from: 0, to: 12, value: 2 },
  ]);
  assert.deepEqual(moveBoard(vertical, "up").moves, [
    { from: 0, to: 0, value: 2 },
    { from: 8, to: 0, value: 2 },
  ]);
  assert.deepEqual(moveBoard(Array(16).fill(0), "left").moves, []);
});
