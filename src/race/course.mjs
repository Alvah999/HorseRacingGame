// Shared deterministic course geometry. A positive lane offset is to the rider's left.
export const COURSE={cx:68,cz:30,rx:46,rz:65,halfWidth:8.2,lanes:8,checkpoints:4};
export const LANE_OFFSETS=Array.from({length:8},(_,i)=>(i-3.5)*1.8);
const {cx,cz,rx,rz}=COURSE, N=720, nodes=[];let total=0;
function point(a){return {x:cx+rx*Math.cos(a),z:cz+rz*Math.sin(a),a}}
for(let i=0;i<=N;i++){const p=point(-Math.PI/2+i/N*Math.PI*2);if(i)total+=Math.hypot(p.x-nodes[i-1].x,p.z-nodes[i-1].z);nodes.push({...p,d:total})}
export const COURSE_LENGTH=total;
export const GATES=Array.from({length:4},(_,i)=>total*(i+1)/4);
export function sampleCourse(distance,lateral=0){
 const d=((distance%total)+total)%total;let lo=0,hi=N;
 while(hi-lo>1){const m=(lo+hi)>>1;if(nodes[m].d<=d)lo=m;else hi=m}
 const a=nodes[lo],b=nodes[hi],t=(d-a.d)/(b.d-a.d),p=point(a.a+(b.a-a.a)*t);
 const tx=-rx*Math.sin(p.a),tz=rz*Math.cos(p.a),l=Math.hypot(tx,tz),dx=tx/l,dz=tz/l;
 return {x:p.x+dz*lateral,z:p.z-dx*lateral,dx,dz,yaw:Math.atan2(dx,dz)};
}
// Conservative radial distance used for vegetation exclusion, not progress.
export function courseClearance(x,z){const a=Math.hypot((x-cx)/rx,(z-cz)/rz);return Math.abs(a-1)*Math.min(rx,rz)}
