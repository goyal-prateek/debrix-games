import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moveBoard, canMove, spawnTile, validSave } from '../src/games/merge2048/rules.ts';
const board = (row: number[]) => [...row, ...Array(12).fill(0)];
test('a tile merges once per move, with exact score and no mutation', () => {
 const input=board([2,2,2,2]); const result=moveBoard(input,'left');
 assert.deepEqual(result.board,board([4,4,0,0])); assert.equal(result.gained,8); assert.equal(input[0],2);
 assert.deepEqual(moveBoard(board([2,2,4,0]),'left').board,board([4,4,0,0]));
});
test('directions preserve order and invalid moves do not change the board', () => {
 assert.deepEqual(moveBoard(board([2,2,4,0]),'right').board,board([0,0,4,4]));
 const vertical=Array(16).fill(0);vertical[0]=2;vertical[4]=2;
 assert.equal(moveBoard(vertical,'up').board[0],4);assert.equal(moveBoard(vertical,'down').board[12],4);
 assert.equal(moveBoard(board([2,4,0,0]),'left').changed,false);
});
test('game over checks empty cells and both axes', () => {
 const full=[2,4,2,4,4,2,4,2,2,4,2,4,4,2,4,2];assert.equal(canMove(full),false);
 assert.equal(canMove([...full.slice(0,15),0]),true); full[1]=2;assert.equal(canMove(full),true);
});
test('spawning fills exactly one empty cell and full boards stay unchanged', () => {
 assert.deepEqual(spawnTile(Array(16).fill(0),()=>0),board([2,0,0,0]));
 const full=Array(16).fill(2);assert.deepEqual(spawnTile(full),full);
});
test('saved progress rejects malformed, huge and inconsistent data', () => {
 assert.equal(validSave({board:board([2,4,0,0]),score:4}),true);
 for(const value of [null,{board:[2],score:0},{board:Array(16).fill(3),score:0},{board:Array(16).fill(0),score:-1},{board:Array(16).fill(2),score:Infinity},{board:Array(16).fill(2),score:2,previous:{board:[2],score:0}}])assert.equal(validSave(value),false);
});
