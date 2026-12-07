import * as THREE from 'three';
import {MeshoptSimplifier} from 'meshoptimizer';
// Index-only reduction keeps original positions, UVs, skin joints and weights.
// Shared immutable LOD geometry; no destructive modification of imported meshes.
const cache=new WeakMap();
function floatPositions(a){const p=new Float32Array(a.count*3);for(let i=0;i<a.count;i++){p[i*3]=a.getX(i);p[i*3+1]=a.getY(i);p[i*3+2]=a.getZ(i)}return p}
function build(g){
 if(cache.has(g))return cache.get(g);
 const p=g.getAttribute('position'),index=g.index;
 if(!p||!index||g.groups.length>1||index.count<360){const result=[g,g,g];cache.set(g,result);return result}
 const pos=floatPositions(p),indices=Uint32Array.from(index.array);
 const variants=[g];for(const [ratio,error] of [[.48,.018],[.20,.055]]){
  try{const [out]=MeshoptSimplifier.simplify(indices,pos,3,Math.max(3,Math.floor(index.count*ratio/3)*3),error);
   if(!out.length||out.length>=index.count){variants.push(g);continue}
   const v=new THREE.BufferGeometry();for(const [name,attr] of Object.entries(g.attributes))v.setAttribute(name,attr);v.morphAttributes=g.morphAttributes;v.morphTargetsRelative=g.morphTargetsRelative;v.setIndex(new THREE.BufferAttribute(out,1));if(g.groups.length===1)v.addGroup(0,out.length,g.groups[0].materialIndex);v.boundingBox=g.boundingBox?.clone()||null;v.boundingSphere=g.boundingSphere?.clone()||null;variants.push(v);
  }catch(err){console.warn('LOD simplification fallback',err);variants.push(g)}
 }
 cache.set(g,variants);return variants
}
export async function prepareLODs(scene){await MeshoptSimplifier.ready;scene.traverse(o=>{if(o.isMesh)build(o.geometry)})}
export function bindLODs(scene){const meshes=[];scene.traverse(o=>{if(o.isMesh){const variants=cache.get(o.geometry)||[o.geometry,o.geometry,o.geometry];meshes.push({mesh:o,variants});if(o.isSkinnedMesh){o.computeBoundingSphere();if(o.boundingSphere)o.boundingSphere.radius+=.7}o.frustumCulled=true}});return meshes}
export function setLOD(meshes,level){let tris=0;for(const {mesh,variants} of meshes){mesh.geometry=variants[level]||variants[0];tris+=(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3}return Math.round(tris)}
