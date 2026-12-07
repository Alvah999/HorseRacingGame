import {useCallback,useEffect,useRef,useState} from 'react';
import {useKeyboardControls} from '@react-three/drei';
import {createRace} from './engine.mjs';
export function useRaceRuntime(active,session,difficulty,seed){
 const worker=useRef(null),race=useRef(createRace()),statusRef=useRef(null),keyboard=useRef({}),touch=useRef({});
 const [status,setStatus]=useState(null),[ready,setReady]=useState(false),[error,setError]=useState(null),[metrics,setMetrics]=useState({fps:0,triangles:0,dpr:1,level:0});
 const post=useCallback(m=>worker.current?.postMessage(m),[]);
 const send=useCallback(()=>{const k={};for(const name of ['forward','back','left','right','sprint','rhythm'])k[name]=!!keyboard.current[name]||!!touch.current[name];post({type:'input',keys:k})},[post]);
 const clear=useCallback(()=>{keyboard.current={};touch.current={};post({type:'input',keys:{}});for(const code of ['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','Space'])window.dispatchEvent(new KeyboardEvent('keyup',{code,key:code==='Space'?' ':code.startsWith('Shift')?'Shift':code.slice(-1).toLowerCase(),bubbles:true}))},[post]);
 const command=useCallback(type=>{clear();post({type})},[clear,post]);
 const setKeyboard=useCallback(k=>{keyboard.current=k;send()},[send]);
 const setTouch=useCallback((name,down)=>{touch.current[name]=down;send()},[send]);
 useEffect(()=>{if(!active)return;
  race.current=createRace();statusRef.current=null;keyboard.current={};touch.current={};setStatus(null);setReady(false);setError(null);
  const w=new Worker(new URL('./race.worker.js',import.meta.url),{type:'module'});worker.current=w;w.postMessage({type:'configure',difficulty,seed});
  w.onmessage=({data})=>{if(data.type!=='state')return;race.current=data.race;statusRef.current=data.status;setStatus(data.status)};
  w.onerror=e=>{setError(e.message||'Race simulation error');setReady(false)};
  const pause=()=>{const s=statusRef.current;if(s&&['running','countdown','replay'].includes(s.phase)&&!s.paused)command('pause');else clear()};
  const hidden=()=>{if(document.hidden)pause()};
  const esc=e=>{if(e.key!=='Escape'||e.repeat)return;const s=statusRef.current;if(s&&['running','countdown','replay'].includes(s.phase)){e.preventDefault();command(s.paused?'resume':'pause')}};
  window.addEventListener('blur',pause);window.addEventListener('keydown',esc);document.addEventListener('visibilitychange',hidden);
  return()=>{window.removeEventListener('blur',pause);window.removeEventListener('keydown',esc);document.removeEventListener('visibilitychange',hidden);w.terminate();if(worker.current===w)worker.current=null;keyboard.current={};touch.current={}};
 },[active,session,command,clear,difficulty,seed]);
 return {race,statusRef,status:ready?status:null,ready,setReady,error,command,setKeyboard,setTouch,clear,metrics,setMetrics};
}
export function KeyboardBridge({setKeyboard}){
 const [subscribe,get]=useKeyboardControls();
 useEffect(()=>{const update=k=>{const focused=document.activeElement?.matches('input,textarea,select,[contenteditable="true"]');setKeyboard(focused||document.hidden?{}:k)};update(get());return subscribe(s=>s,update)},[subscribe,get,setKeyboard]);
 return null;
}
