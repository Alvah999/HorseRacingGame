import React,{useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {useRiderGLTF} from './riderLoader.jsx';
import * as THREE from 'three';
import {createPortal} from '@react-three/fiber';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {Costume} from '../visual/Costume.jsx';
import {bindLODs,setLOD} from '../race/lod.js';
const SADDLE=new THREE.Vector3(0,.28,-.045);
const RIDER_SCALE=.86;
const required=['hips','spine','chest','thigh_L','thigh_R','calf_L','calf_R','foot_L','foot_R','upperarm_L','upperarm_R','forearm_L','forearm_R','hand_L','hand_R'];
// Rotate a skeletal joint towards an authored direction in model coordinates.
// Preserve bone length and rest roll using a shortest-arc quaternion.
function aim(bone,child,xyz){
 bone.updateWorldMatrix(true,true);
 const a=bone.getWorldPosition(new THREE.Vector3()),b=child.getWorldPosition(new THREE.Vector3());
 const current=b.sub(a).normalize(),target=new THREE.Vector3(...xyz).normalize();
 if(current.lengthSq()<.1||target.lengthSq()<.1)return;
 const q=new THREE.Quaternion().setFromUnitVectors(current,target).multiply(bone.getWorldQuaternion(new THREE.Quaternion()));
 const parentQ=bone.parent.getWorldQuaternion(new THREE.Quaternion());
 bone.quaternion.copy(parentQ.invert().multiply(q)).normalize();
 bone.updateWorldMatrix(true,true);
}
function prepare(gltf){
 const model=clone(gltf.scene),bones={};
 model.traverse(o=>{if(o.isBone)bones[o.name]=o;if(o.isMesh){o.castShadow=false;o.receiveShadow=false}});
 for(const name of required)if(!bones[name])throw new Error('Rider rig missing '+name);
 model.updateMatrixWorld(true);
 // The source humanoid faces +Z. A seated straddle, not a renamed walking clip.
 for(const [side,sign] of [['L',1],['R',-1]]){
  aim(bones['thigh_'+side],bones['calf_'+side],[sign*.70,-.55,.48]);
  aim(bones['calf_'+side],bones['foot_'+side],[sign*.22,-.90,-.38]);
  if(bones['toe_'+side])aim(bones['foot_'+side],bones['toe_'+side],[0,-.14,1]);
  aim(bones['upperarm_'+side],bones['forearm_'+side],[sign*.20,-.82,.52]);
  aim(bones['forearm_'+side],bones['hand_'+side],[-sign*.24,.06,1]);
 }
 model.updateMatrixWorld(true);
 const hip=bones.hips.getWorldPosition(new THREE.Vector3());
 const chestRest=bones.chest.quaternion.clone(),spineRest=bones.spine.quaternion.clone();
 return {model,bones,hip,chestRest,spineRest};
}
export function MountedRider({anchor,motion,shadow=false,onReady,qualityRef,lodEnabled=false,hands}){
 const gltf=useRiderGLTF(),data=useMemo(()=>prepare(gltf),[gltf]);
 const lods=useMemo(()=>lodEnabled?bindLODs(data.model):[],[data,lodEnabled]),lodLevel=useRef(-1);const mount=useRef(),pos=useMemo(()=>new THREE.Vector3(),[]),q=useMemo(()=>new THREE.Quaternion(),[]),pq=useMemo(()=>new THREE.Quaternion(),[]),lean=useMemo(()=>new THREE.Quaternion(),[]),axis=useMemo(()=>new THREE.Vector3(1,0,0),[]);
 useEffect(()=>{data.model.traverse(o=>{if(o.isMesh)o.castShadow=shadow});if(hands)hands.current=[data.bones.hand_L,data.bones.hand_R];onReady?.(true);return()=>{if(hands)hands.current=[];onReady?.(false)}},[data,shadow,onReady]);
 useFrame(({camera})=>{const group=mount.current;if(!group||!anchor||!group.parent)return;
  if(group.parent.visible===false)return;
  if(lodEnabled){const dist=group.getWorldPosition(pos).distanceTo(camera.position);const level=Math.max(qualityRef.current,dist>45?2:dist>18?1:0);if(level!==lodLevel.current){setLOD(lods,level);lodLevel.current=level}}
  anchor.updateWorldMatrix(true,false);pos.copy(SADDLE);anchor.localToWorld(pos);group.parent.worldToLocal(pos);group.position.copy(pos);
  anchor.getWorldQuaternion(q);group.parent.getWorldQuaternion(pq);group.quaternion.copy(pq.invert().multiply(q));
  const state=motion.current||{},phase=state.phase||0,fast=state.clip==='Gallop',trot=state.clip==='Trot';
  const base=fast?.34:trot?.16:.075;
  const pulse=(fast?.045:trot?.028:.012)*Math.sin(phase*Math.PI*2);
  lean.setFromAxisAngle(axis,base+pulse);data.bones.spine.quaternion.copy(data.spineRest).multiply(lean);
  lean.setFromAxisAngle(axis,-base*.32);data.bones.chest.quaternion.copy(data.chestRest).multiply(lean);
 },-1);
 return <group ref={mount} dispose={null}><group scale={RIDER_SCALE}><group position={[-data.hip.x,-data.hip.y,-data.hip.z]}><primitive object={data.model}/><Costume bones={data.bones}/>{createPortal(<group position={[0,.025,0]}><mesh scale={[.16,.045,.115]}><sphereGeometry args={[1,16,8]}/><meshStandardMaterial color="#a67a38" roughness={.95}/></mesh></group>,data.bones.hips)}{data.bones.head&&createPortal(<group position={[0,.16,0]}><mesh><cylinderGeometry args={[.085,.13,.045,16]}/><meshStandardMaterial color="#352c27"/></mesh><mesh position={[0,.055,0]}><coneGeometry args={[.09,.12,16]}/><meshStandardMaterial color="#743c31"/></mesh></group>,data.bones.head)}</group></group></group>
}
