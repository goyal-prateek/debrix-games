export type Direction = 'left' | 'right' | 'up' | 'down';
export type Snapshot = { board: number[]; score: number };
export type Save = Snapshot & { previous?: Snapshot; continued?: boolean };

export function moveBoard(board: number[], direction: Direction) {
 const output=Array(16).fill(0); let gained=0;
 for(let line=0;line<4;line++) {
  const indices=Array.from({length:4},(_,i)=>direction==='left'?line*4+i:direction==='right'?line*4+3-i:direction==='up'?i*4+line:(3-i)*4+line);
  const values=indices.map(i=>board[i]).filter(Boolean);const merged:number[]=[];
  for(let i=0;i<values.length;i++) {
   if(values[i]===values[i+1]) { const value=values[i]*2;merged.push(value);gained+=value;i++; }
   else merged.push(values[i]);
  }
  indices.forEach((index,i)=>output[index]=merged[i]||0);
 }
 return {board:output,gained,changed:output.some((v,i)=>v!==board[i])};
}
export function canMove(board:number[]) {
 return board.some((v,i)=>v===0 || (i%4<3&&v===board[i+1]) || (i<12&&v===board[i+4]));
}
export function spawnTile(board:number[],random= Math.random):number[] {
 const empty=board.flatMap((value,i)=>value===0?[i]:[]); if(!empty.length)return [...board];
 const next=[...board];next[empty[Math.min(empty.length-1,Math.floor(random()*empty.length))]]=random()<.9?2:4;return next;
}
export function newGame():Save {return {board:spawnTile(spawnTile(Array(16).fill(0))),score:0};}
function validSnapshot(value:unknown):value is Snapshot {
 if(!value||typeof value!=='object')return false;
 const v=value as Snapshot;
 return Array.isArray(v.board)&&v.board.length===16&&v.board.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=2**30&&(n===0||(n>=2&&Number.isInteger(Math.log2(n)))))&&v.board.some(Boolean)&&Number.isSafeInteger(v.score)&&v.score>=0;
}
export function validSave(value:unknown):value is Save {
 if(!validSnapshot(value))return false;const v=value as Save;
 return (v.previous===undefined||validSnapshot(v.previous))&&(v.continued===undefined||typeof v.continued==='boolean');
}
