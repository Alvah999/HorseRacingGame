import React,{useEffect,useMemo,useRef,Suspense} from 'react';
import {useFrame} from '@react-three/fiber';
import {useGLTF} from '@react-three/drei';
import * as THREE from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {height} from '../world/terrain.mjs';
import {gait,cadence,phaseTime,approach} from '../motion.mjs';
import {makePatrol,samplePatrol,patrolSpeed,NPC_COUNT} from './patrol.mjs';
import {MountedRider} from './Rider.jsx';
import {useRiderGLTF} from './riderLoader.jsx';
const MODEL=import.meta.env.BASE_URL+'assets/bay-horse.glb';
const coats=['#ffffff','#6f5a4c','#b99f83','#cc9564','#a3a3a3','#855336','#d8b487'];
function NPC({index,paused}){
 const gltf=useGLTF(MODEL),group=useRef(),path=useMemo(()=>makePatrol(index),[index]);
 const model=useMemo(()=>clone(gltf.scene),[gltf]);
 const resources=useMemo(()=>{const map=new Map();model.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;const get=m=>{if(!/^(Coat|Hair)$/.test(m.name))return m;if(!map.has(m.uuid)){const c=m.clone();if(m.name==='Coat')c.color.multiply(new THREE.Color(coats[index]));map.set(m.uuid,c)}return map.get(m.uuid)};o.material=Array.isArray(o.material)?o.material.map(get):get(o.material)}});return [...map.values()]},[model,index]);
 const mixer=useMemo(()=>new THREE.AnimationMixer(model),[model]);
 const actions=useMemo(()=>Object.fromEntries(gltf.animations.map(c=>[c.name,mixer.clipAction(c)])),[gltf,mixer]);
 const active=useRef(null),speed=useRef(patrolSpeed(index,0)),distance=useRef(path.length*(.12+index/7)),time=useRef(0),state=useRef({clip:'Idle',phase:0}),anchor=useMemo(()=>model.getObjectByName('Spine'),[model]);
 useEffect(()=>()=>{mixer.stopAllAction();mixer.uncacheRoot(model);resources.forEach(m=>m.dispose())},[mixer,model,resources]);
 useFrame((_,delta)=>{if(!group.current)return;const dt=Math.min(delta,.1);if(!paused){time.current+=dt;speed.current=approach(speed.current,patrolSpeed(index,time.current),dt);distance.current+=speed.current*dt;}
  const p=samplePatrol(path,distance.current);const h=height(p.x,p.z);const ahead=height(p.x+p.dx*.65,p.z+p.dz*.65);group.current.position.set(p.x,h,p.z);group.current.rotation.set(-Math.atan2(ahead-h,.65),p.yaw,0,'YXZ');
  const name=paused?'Idle':gait(speed.current,state.current.clip),next=actions[name]||actions.Idle;
  if(next&&next!==active.current){const prev=active.current;Object.values(actions).forEach(a=>{if(a!==prev&&a!==next)a.stop()});next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1).play();if(prev){next.time=phaseTime(prev.time,prev.getClip().duration,next.getClip().duration);prev.crossFadeTo(next,.32,false)}active.current=next}
  if(active.current){active.current.setEffectiveTimeScale(paused?1:cadence(name,speed.current));mixer.update(dt);state.current={clip:name,phase:(active.current.time/active.current.getClip().duration)%1}}
  group.current.updateMatrixWorld(true);
 },-2);
 return <group ref={group} dispose={null}><primitive object={model}/>{anchor&&<MountedRider anchor={anchor} motion={state}/>}</group>
}
export function NPCs({paused,onReady}){
 // Load the shared assets before declaring the group ready.
 useGLTF(MODEL);useRiderGLTF();
 useEffect(()=>{onReady?.(NPC_COUNT);return()=>onReady?.(0)},[onReady]);
 return <>{Array.from({length:NPC_COUNT},(_,i)=><NPC key={i} index={i} paused={paused}/>)}</>
}
