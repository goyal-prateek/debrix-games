import { useEffect, useRef, useState, type ReactNode } from 'react';
import { readLocal, writeLocal } from './storage';
import './originals.css';
export function usePause() {
 const [paused,setPaused]=useState(false);
 useEffect(()=>{const hide=()=>{if(document.hidden)setPaused(true);};document.addEventListener('visibilitychange',hide);return()=>document.removeEventListener('visibilitychange',hide);},[]);
 return [paused,setPaused] as const;
}
export function useBest(id:string,score:number) {
 const [best,setBest]=useState(0);
 useEffect(()=>{const saved=readLocal(`${id}:best`);if(typeof saved==='number'&&Number.isSafeInteger(saved)&&saved>=0)setBest(saved);},[id]);
 useEffect(()=>{if(score>best){setBest(score);writeLocal(`${id}:best`,score);}},[score,best,id]);
 return Math.max(best,score);
}
export function GameShell({title,number,subtitle,score,best,paused,onPause,onReset,children,tools,hint}:{title:string;number:string;subtitle:string;score:number;best:number;paused:boolean;onPause:(value:boolean)=>void;onReset:()=>void;children:ReactNode;tools?:ReactNode;hint:string}) {
 const confirm=useRef<HTMLDialogElement>(null);
 return <main className="original-game">
  <header className="original-heading"><p className="original-label">DEBRIX ORIGINALS / {number}</p><h1>{title}</h1><p>{subtitle}</p></header>
  <div className="original-scores"><div><span>Score</span><strong data-testid="score">{score.toLocaleString()}</strong></div><div><span>Personal best</span><strong>{best.toLocaleString()}</strong></div><button className="original-icon-button" onClick={()=>onPause(!paused)} aria-label={paused?'Resume game':'Pause game'}>{paused?'▶':'Ⅱ'}</button></div>
  <div className="original-scene">{children}{paused&&<div className="original-overlay"><h2>Take your time.</h2><p>Your game is paused.</p><button className="original-button primary" onClick={()=>onPause(false)}>Resume game</button></div>}</div>
  <p className="original-hint">{hint}</p><div className="original-actions">{tools}<button className="original-button" onClick={()=>{onPause(true);confirm.current?.showModal();}}>New game</button></div>
  <dialog ref={confirm} className="original-dialog" onCancel={()=>onPause(false)}><h2>Start a fresh game?</h2><p>Your current run will be replaced. Your best stays.</p><div className="original-actions"><button className="original-button" autoFocus onClick={()=>{confirm.current?.close();onPause(false);}}>Keep playing</button><button className="original-button primary" onClick={()=>{confirm.current?.close();onReset();onPause(false);}}>Start new game</button></div></dialog>
 </main>;
}
export function DirectionButtons({onMove,disabled=false}:{onMove:(direction:'up'|'down'|'left'|'right')=>void;disabled?:boolean}) {
 return <div className="direction-buttons" aria-label="Direction controls">{(['left','up','down','right'] as const).map((d,i)=><button key={d} disabled={disabled} className="original-button" aria-label={`Move ${d}`} onClick={()=>onMove(d)}>{['←','↑','↓','→'][i]}</button>)}</div>;
}
