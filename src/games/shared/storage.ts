export function readLocal(key:string):unknown {try{return JSON.parse(localStorage.getItem(`debrix:${key}`)||'null');}catch{return null;}}
export function writeLocal(key:string,value:unknown):boolean {try{localStorage.setItem(`debrix:${key}`,JSON.stringify(value));return true;}catch{return false;}}
