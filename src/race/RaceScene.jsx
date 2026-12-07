import React,{useEffect,useMemo,useRef,useState} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {useGLTF} from '@react-three/drei';
import * as THREE from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {FinishCrowd,finishPresentation} from '../visual/Showcase.jsx';
import {Tack} from '../visual/Tack.jsx';
import {Dust} from '../visual/Dust.jsx';
import {makeMotionRefiner} from '../visual/locomotion.js';
import {cameraFov} from '../visual/hoof.mjs';
import {MountedRider} from '../characters/Rider.jsx';
import {useRiderGLTF} from '../characters/riderLoader.jsx';
import {gait,cadence,phaseTime} from '../motion.mjs';
import {height} from '../world/terrain.mjs';
import {COURSE,COURSE_LENGTH,GATES,sampleCourse} from './course.mjs';
import {runnerPose,RACERS} from './engine.mjs';
import {surfaceAt} from './gameplay.mjs';
import {prepareLODs,bindLODs,setLOD} from './lod.js';
import {KeyboardBridge} from './runtime.jsx';
import {RacePerformance} from './Performance.jsx';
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
 return <><Ribbon from={0} to={COURSE_LENGTH} a={-COURSE.halfWidth} b={COURSE.halfWidth} color="#9d8865"/><Ribbon from={COURSE_LENGTH*.37} to={COURSE_LENGTH*.52} a={-COURSE.halfWidth} b={COURSE.halfWidth} offset={.145} color="#77804e"/><Ribbon from={COURSE_LENGTH*.72} to={COURSE_LENGTH*.83} a={-COURSE.halfWidth} b={COURSE.halfWidth} offset={.145} color="#716b59"/>
 <Ribbon from={0} to={COURSE_LENGTH} a={-COURSE.halfWidth} b={-COURSE.halfWidth+.15} offset={.15} color="#eadab0"/>
 <Ribbon from={0} to={COURSE_LENGTH} a={COURSE.halfWidth-.15} b={COURSE.halfWidth} offset={.15} color="#eadab0"/>
 {GATES.slice(0,-1).map(d=><React.Fragment key={d}><Ribbon from={d-.18} to={d+.18} a={-COURSE.halfWidth} b={COURSE.halfWidth} offset={.18} color="#e9c687"/><Gate distance={d}/></React.Fragment>)}
 {Array.from({length:2},(_,row)=>Array.from({length:16},(_,col)=><Ribbon key={row+'-'+col} from={-.9+row*.9} to={row*.9} a={-COURSE.halfWidth+col*COURSE.halfWidth/8} b={-COURSE.halfWidth+(col+1)*COURSE.halfWidth/8} offset={.2} color={(row+col)%2?'#272c29':'#f4ead5'}/>))}
 <Gate distance={0} finish/>
 <instancedMesh ref={posts} args={[null,null,markers.length*2]}><cylinderGeometry args={[.055,.08,.75,6]}/><meshStandardMaterial color="#c6b18b"/></instancedMesh></>
}
function RaceHorse({id,race,gltf,riderVisible,qualityRef}){
 const hands=useRef([]),speedRef=useRef(0),finishAge=useRef(0);const group=useRef(),model=useMemo(()=>clone(gltf.scene),[gltf]),state=useRef({clip:'Idle',phase:0});
 const mats=useMemo(()=>{const made=[];model.traverse(o=>{if(!o.isMesh)return;o.castShadow=id===0;o.receiveShadow=false;if(id===0)return;const paint=m=>{if(m.name!=='Coat')return m;const copy=m.clone();copy.color.multiply(new THREE.Color(RACERS[id].color));made.push(copy);return copy};o.material=Array.isArray(o.material)?o.material.map(paint):paint(o.material)});return made},[model,id]);
 const refiner=useMemo(()=>makeMotionRefiner(model),[model]);const mixer=useMemo(()=>new THREE.AnimationMixer(model),[model]);const clips=useMemo(()=>Object.fromEntries(gltf.animations.map(c=>[c.name,mixer.clipAction(c)])),[mixer,gltf]);
 const lods=useMemo(()=>bindLODs(model),[model]),lodLevel=useRef(-1),active=useRef(null),anchor=useMemo(()=>model.getObjectByName('Spine'),[model]);
 useEffect(()=>()=>{mixer.stopAllAction();mixer.uncacheRoot(model);mats.forEach(m=>m.dispose())},[mixer,model,mats]);
 useFrame(({camera},delta)=>{if(!group.current)return;const r=race.current.runners[id],p=runnerPose(r),dt=Math.min(delta,.1);
  group.current.visible=id===0||!r.cleared;const dist=Math.hypot(camera.position.x-p.x,camera.position.z-p.z);const level=id===0?Math.min(1,qualityRef.current):Math.max(qualityRef.current,dist>45?2:dist>18?1:0);if(lodLevel.current!==level){setLOD(lods,level);lodLevel.current=level}if(!group.current.visible)return;
  group.current.position.set(p.x,p.y+.11,p.z);group.current.rotation.set(p.pitch,p.yaw,0,'YXZ');
  finishAge.current=r.finishTime!==null?finishAge.current+dt:0;const presentation=r.finishTime!==null&&id===0?finishPresentation(finishAge.current):{animationRate:1};const name=gait(p.speed,state.current.clip),next=clips[name]||clips.Idle;
  if(next&&next!==active.current){const prev=active.current;for(const a of Object.values(clips))if(a!==prev&&a!==next)a.stop();next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1).play();if(prev){next.time=phaseTime(prev.time,prev.getClip().duration,next.getClip().duration);prev.crossFadeTo(next,.3,false)}active.current=next}
  if(active.current){active.current.setEffectiveTimeScale(cadence(name,p.speed));mixer.update(dt*presentation.animationRate);state.current={clip:name,phase:(active.current.time/active.current.getClip().duration)%1}}
  group.current.updateMatrixWorld(true);speedRef.current=p.speed;if(id===0||qualityRef.current<2)refiner.update(dt,p.speed,state.current.phase,0,r.stamina);
 },-2);
 return <><group ref={group} dispose={null}><primitive object={model}/>{anchor&&riderVisible&&<MountedRider anchor={anchor} motion={state} shadow={id===0} qualityRef={qualityRef} lodEnabled hands={hands}/>}<Tack model={model} hands={hands}/></group>{id===0&&<Dust model={model} speedRef={speedRef} qualityRef={qualityRef}/>}</>
}
function RaceCamera({race}){
 const {camera}=useThree(),look=useRef(null),desired=useMemo(()=>new THREE.Vector3(),[]),target=useMemo(()=>new THREE.Vector3(),[]);
 useFrame((_,delta)=>{const r=race.current.runners[0],p=runnerPose(r);const back=race.current.phase==='ready'||race.current.phase==='countdown'?18:9.5+p.speed*.15;const finish=r.finishTime!==null;const bob=Math.sin(r.rhythmPhase*6.283)*Math.min(.045,p.speed*.003);
  desired.set(p.x-p.dx*back,p.y+(race.current.phase==='ready'||race.current.phase==='countdown'?7.5:4.2)+p.speed*.03+bob,p.z-p.dz*back);desired.y=Math.max(desired.y,height(desired.x,desired.z)+1.5);
  if(race.current.phase==='ready'||race.current.phase==='countdown'){desired.x+=p.dz*1.4;desired.z-=p.dx*1.4;}if(finish){desired.x+=p.dz*3;desired.z-=p.dx*3;}target.set(p.x+p.dx*2.6,p.y+1.55,p.z+p.dz*2.6);if(camera.isPerspectiveCamera){camera.fov=THREE.MathUtils.lerp(camera.fov,finish?43:cameraFov(p.speed),1-Math.exp(-3*Math.min(delta,.15)));camera.updateProjectionMatrix()}
  if(!look.current){look.current=target.clone();camera.position.copy(desired)}
  camera.position.lerp(desired,1-Math.exp(-5*Math.min(delta,.15)));look.current.lerp(target,1-Math.exp(-6*Math.min(delta,.15)));camera.lookAt(look.current)
 },-.5);return null;
}
export function RaceScene({runtime,quality}){
 const gltf=useGLTF(MODEL),rider=useRiderGLTF(),qualityRef=useRef(1),[prepared,setPrepared]=useState(false);
 const {race,setReady,setKeyboard,setMetrics}=runtime;
 useEffect(()=>{let alive=true;Promise.all([prepareLODs(gltf.scene),prepareLODs(rider.scene)]).then(()=>{if(alive)setPrepared(true)}).catch(err=>{console.warn('LOD preparation failed; original models retained',err);if(alive)setPrepared(true)});return()=>{alive=false;setReady(false)}},[gltf,rider,setReady]);
 useEffect(()=>{if(prepared)setReady(true)},[prepared,setReady]);
 return <><KeyboardBridge setKeyboard={setKeyboard}/><RacePerformance quality={quality} qualityRef={qualityRef} onMetrics={setMetrics}/><RaceCourse/><FinishCrowd race={race}/>{prepared&&RACERS.map((r,id)=><RaceHorse key={id} id={id} race={race} gltf={gltf} riderVisible qualityRef={qualityRef}/>)}<RaceCamera race={race}/></>
}
