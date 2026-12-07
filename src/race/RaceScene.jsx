import React,{useEffect,useMemo,useRef} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {useGLTF,useKeyboardControls} from '@react-three/drei';
import * as THREE from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {MountedRider} from '../characters/Rider.jsx';
import {useRiderGLTF} from '../characters/riderLoader.jsx';
import {gait,cadence,phaseTime} from '../motion.mjs';
import {height} from '../world/terrain.mjs';
import {COURSE,COURSE_LENGTH,GATES,sampleCourse} from './course.mjs';
import {createRace,startRace,stepRace,runnerPose,snapshot,RACERS} from './engine.mjs';
const MODEL=import.meta.env.BASE_URL+'assets/bay-horse.glb';

function ribbon(from,to,widthStart,widthEnd,offset=.12){
 const n=Math.max(2,Math.ceil((to-from)/1.1)),pos=[],idx=[];
 for(let i=0;i<=n;i++){const d=from+(to-from)*i/n;for(const l of [widthStart,widthEnd]){const p=sampleCourse(d,l);pos.push(p.x,height(p.x,p.z)+offset,p.z)}if(i<n){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g
}
function Ribbon({from,to,a,b,color,offset=.12}){const geo=useMemo(()=>ribbon(from,to,a,b,offset),[from,to,a,b,offset]);useEffect(()=>()=>geo.dispose(),[geo]);return <mesh geometry={geo} receiveShadow><meshStandardMaterial color={color} roughness={.95} side={THREE.DoubleSide}/></mesh>}
function Gate({distance,finish=false}){
 const p=sampleCourse(distance),left=sampleCourse(distance,COURSE.halfWidth+.3),right=sampleCourse(distance,-COURSE.halfWidth-.3);
 const base=Math.max(height(left.x,left.z),height(right.x,right.z)),color=finish?'#e8c78a':'#d5b177';
 return <><group position={[p.x,base,p.z]} rotation={[0,p.yaw,0]}><mesh position={[0,3.7,0]}><boxGeometry args={[COURSE.halfWidth*2+.8,.32,.32]}/><meshStandardMaterial color={color}/></mesh>{finish&&<mesh position={[0,3.35,0]}><boxGeometry args={[4.6,.44,.18]}/><meshStandardMaterial color="#29352d"/></mesh>}</group>
 {[left,right].map((q,i)=><group key={i} position={[q.x,height(q.x,q.z),q.z]}><mesh position={[0,(base-height(q.x,q.z)+3.8)/2,0]}><cylinderGeometry args={[.105,.13,base-height(q.x,q.z)+3.8,8]}/><meshStandardMaterial color="#bc955f"/></mesh><mesh position={[.31,3.18,0]}><boxGeometry args={[.65,.46,.045]}/><meshStandardMaterial color={finish?'#e9dec5':'#bf653d'} side={THREE.DoubleSide}/></mesh></group>)}</>
}
function RaceCourse(){
 const markers=useMemo(()=>Array.from({length:Math.ceil(COURSE_LENGTH/5)},(_,i)=>i*5),[]);
 const posts=useRef();
 useEffect(()=>{const o=new THREE.Object3D();let i=0;for(const d of markers)for(const l of [-COURSE.halfWidth-.05,COURSE.halfWidth+.05]){const p=sampleCourse(d,l);o.position.set(p.x,height(p.x,p.z)+.37,p.z);o.updateMatrix();posts.current.setMatrixAt(i++,o.matrix)}posts.current.instanceMatrix.needsUpdate=true;posts.current.computeBoundingSphere()},[markers]);
 return <><Ribbon from={0} to={COURSE_LENGTH} a={-COURSE.halfWidth} b={COURSE.halfWidth} color="#9d8865"/>
 <Ribbon from={0} to={COURSE_LENGTH} a={-COURSE.halfWidth} b={-COURSE.halfWidth+.15} offset={.15} color="#eadab0"/>
 <Ribbon from={0} to={COURSE_LENGTH} a={COURSE.halfWidth-.15} b={COURSE.halfWidth} offset={.15} color="#eadab0"/>
 {GATES.slice(0,-1).map(d=><React.Fragment key={d}><Ribbon from={d-.18} to={d+.18} a={-COURSE.halfWidth} b={COURSE.halfWidth} offset={.18} color="#e9c687"/><Gate distance={d}/></React.Fragment>)}
 {Array.from({length:2},(_,row)=>Array.from({length:16},(_,col)=><Ribbon key={row+'-'+col} from={-.9+row*.9} to={row*.9} a={-COURSE.halfWidth+col*COURSE.halfWidth/8} b={-COURSE.halfWidth+(col+1)*COURSE.halfWidth/8} offset={.2} color={(row+col)%2?'#272c29':'#f4ead5'}/>))}
 <Gate distance={0} finish/>
 <instancedMesh ref={posts} args={[null,null,markers.length*2]}><cylinderGeometry args={[.055,.08,.75,6]}/><meshStandardMaterial color="#c6b18b"/></instancedMesh></>
}
function RaceHorse({id,race,gltf,riderVisible}){
 const group=useRef(),model=useMemo(()=>clone(gltf.scene),[gltf]),state=useRef({clip:'Idle',phase:0});
 const mats=useMemo(()=>{const made=[];model.traverse(o=>{if(!o.isMesh)return;o.castShadow=id===0;o.receiveShadow=false;if(id===0)return;const paint=m=>{if(m.name!=='Coat')return m;const copy=m.clone();copy.color.multiply(new THREE.Color(RACERS[id].color));made.push(copy);return copy};o.material=Array.isArray(o.material)?o.material.map(paint):paint(o.material)});return made},[model,id]);
 const mixer=useMemo(()=>new THREE.AnimationMixer(model),[model]);const clips=useMemo(()=>Object.fromEntries(gltf.animations.map(c=>[c.name,mixer.clipAction(c)])),[mixer,gltf]);
 const active=useRef(null),anchor=useMemo(()=>model.getObjectByName('Spine'),[model]);
 useEffect(()=>()=>{mixer.stopAllAction();mixer.uncacheRoot(model);mats.forEach(m=>m.dispose())},[mixer,model,mats]);
 useFrame((_,delta)=>{if(!group.current)return;const r=race.current.runners[id],p=runnerPose(r),dt=Math.min(delta,.1);
  group.current.position.set(p.x,p.y+.11,p.z);group.current.rotation.set(p.pitch,p.yaw,0,'YXZ');
  const name=gait(r.speed,state.current.clip),next=clips[name]||clips.Idle;
  if(next&&next!==active.current){const prev=active.current;for(const a of Object.values(clips))if(a!==prev&&a!==next)a.stop();next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1).play();if(prev){next.time=phaseTime(prev.time,prev.getClip().duration,next.getClip().duration);prev.crossFadeTo(next,.3,false)}active.current=next}
  if(active.current){active.current.setEffectiveTimeScale(cadence(name,r.speed));mixer.update(dt);state.current={clip:name,phase:(active.current.time/active.current.getClip().duration)%1}}
  group.current.updateMatrixWorld(true)
 },-2);
 return <group ref={group} dispose={null}><primitive object={model}/>{anchor&&riderVisible&&<MountedRider anchor={anchor} motion={state} shadow={id===0}/>}</group>
}
function RaceCamera({race}){
 const {camera}=useThree(),look=useRef(null),desired=useMemo(()=>new THREE.Vector3(),[]),target=useMemo(()=>new THREE.Vector3(),[]);
 useFrame((_,delta)=>{const p=runnerPose(race.current.runners[0]);const back=7.8+p.speed*.13;
  desired.set(p.x-p.dx*back,p.y+3.7+p.speed*.03,p.z-p.dz*back);desired.y=Math.max(desired.y,height(desired.x,desired.z)+1.5);
  target.set(p.x+p.dx*2.6,p.y+1.55,p.z+p.dz*2.6);
  if(!look.current){look.current=target.clone();camera.position.copy(desired)}
  camera.position.lerp(desired,1-Math.exp(-5*Math.min(delta,.15)));look.current.lerp(target,1-Math.exp(-6*Math.min(delta,.15)));camera.lookAt(look.current)
 },-.5);return null;
}
export function RaceScene({startSignal,onSnapshot,touchKeys}){
 const gltf=useGLTF(MODEL);useRiderGLTF();
 const race=useRef(createRace()),acc=useRef(0),last=useRef(0),seen=useRef(startSignal);const [,keys]=useKeyboardControls();
 useEffect(()=>{onSnapshot(snapshot(race.current))},[onSnapshot]);
 useFrame((_,delta)=>{
  if(startSignal!==seen.current){seen.current=startSignal;race.current=startRace(race.current);onSnapshot(snapshot(race.current))}
  if(document.hidden)return;
  const focused=document.activeElement?.matches('input,textarea,select,[contenteditable="true"]');
  const k=focused||!document.hasFocus()?{}:keys(),touch=touchKeys.current||{},input={};
  for(const name of ['forward','back','left','right','sprint'])input[name]=!!k[name]||!!touch[name];
  acc.current=Math.min(.25,acc.current+Math.min(delta,.25));while(acc.current>=1/60){race.current=stepRace(race.current,input,1/60);acc.current-=1/60}
  last.current+=delta;if(last.current>=.16){last.current=0;onSnapshot(snapshot(race.current))}
 },-3);
 return <><RaceCourse/>{RACERS.map((r,id)=><RaceHorse key={id} id={id} race={race} gltf={gltf} riderVisible/>)}<RaceCamera race={race}/></>
}
