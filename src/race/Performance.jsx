import React,{useEffect,useRef} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
export function RacePerformance({quality,onMetrics,qualityRef}){
 const {gl,setDpr}=useThree(),frames=useRef(0),elapsed=useRef(0),good=useRef(0),scale=useRef(1),last=useRef(performance.now());
 useEffect(()=>{scale.current=quality==='low'?.75:1;qualityRef.current=quality==='low'?2:quality==='high'?0:1;setDpr(Math.min(window.devicePixelRatio||1,quality==='high'?1.5:1)*scale.current);last.current=performance.now()},[quality,setDpr,qualityRef]);
 useFrame(()=>{const now=performance.now(),dt=(now-last.current)/1000;last.current=now;frames.current++;elapsed.current+=dt;
  if(elapsed.current<1)return;
  const fps=Math.round(frames.current/elapsed.current);frames.current=0;elapsed.current=0;
  if(fps<25){good.current=0;scale.current=Math.max(.6,scale.current-.1);qualityRef.current=Math.min(2,qualityRef.current+1)}
  else if(fps>48){good.current++;if(good.current>=4){good.current=0;scale.current=Math.min(1,scale.current+.08);qualityRef.current=Math.max(quality==='low'?2:quality==='high'?0:1,qualityRef.current-1)}}else good.current=0;
  const dpr=Math.min(window.devicePixelRatio||1,quality==='high'?1.5:1)*scale.current;setDpr(dpr);
  onMetrics({fps,triangles:gl.info.render.triangles,dpr:Math.round(dpr*100)/100,level:qualityRef.current});
 });return null
}
export function ContextMonitor({onChange}){const {gl}=useThree();useEffect(()=>{const canvas=gl.domElement;const lost=e=>{e.preventDefault();onChange(true)},restored=()=>onChange(false);canvas.addEventListener('webglcontextlost',lost);canvas.addEventListener('webglcontextrestored',restored);return()=>{canvas.removeEventListener('webglcontextlost',lost);canvas.removeEventListener('webglcontextrestored',restored)}},[gl,onChange]);return null}
