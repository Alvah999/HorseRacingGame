// Independent, noncompetitive patrol lanes. Distances in metres.
export const NPC_COUNT=7;
export function makePatrol(index){
 if(!Number.isInteger(index)||index<0||index>=NPC_COUNT)throw new RangeError('Invalid NPC index');
 const rx=8.5+index*1.45,rz=10+index*1.45,cx=4,cz=-21,steps=256;
 const samples=[];let length=0,last;
 for(let i=0;i<=steps;i++){
  const a=i/steps*Math.PI*2,p={x:cx+rx*Math.cos(a),z:cz+rz*Math.sin(a),a};
  if(last)length+=Math.hypot(p.x-last.x,p.z-last.z);
  samples.push({...p,d:length});last=p;
 }
 return {index,rx,rz,cx,cz,length,samples};
}
export function samplePatrol(path,distance){
 const d=((distance%path.length)+path.length)%path.length;
 const list=path.samples;let lo=0,hi=list.length-1;
 while(hi-lo>1){const m=(hi+lo)>>1;if(list[m].d<=d)lo=m;else hi=m}
 const a=list[lo],b=list[hi],t=(d-a.d)/(b.d-a.d),angle=a.a+(b.a-a.a)*t;
 const dx=-path.rx*Math.sin(angle),dz=path.rz*Math.cos(angle);
 const len=Math.hypot(dx,dz);
 return {x:path.cx+path.rx*Math.cos(angle),z:path.cz+path.rz*Math.sin(angle),dx:dx/len,dz:dz/len,yaw:Math.atan2(dx,dz)};
}
export function patrolSpeed(index,time){return Math.max(1.6,Math.min(7.8,2.3+index*.72+.65*Math.sin(time*.31+index*1.8)))}
export function patrolClearance(x,z){return Math.hypot((x-4)/21,(z+21)/23)}
