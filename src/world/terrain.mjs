// Fictional Khuvsgul-inspired terrain; positions in meters.
import {patrolClearance} from '../characters/patrol.mjs';
import {courseClearance} from '../race/course.mjs';
export const LAKE={x:-61,z:-74,rx:51,rz:67,level:-1.05};
export const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)};
export const random=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
export const trailX=z=>3*Math.sin(z*.045)+.016*z+7*Math.sin(z*.013);
export const trailDistance=(x,z)=>Math.abs(x-trailX(z));
export const lakeRadius=(x,z)=>Math.hypot((x-LAKE.x)/LAKE.rx,(z-LAKE.z)/LAKE.rz);
const lerp=(a,b,t)=>a+(b-a)*t;
export function height(x,z){
 const d=Math.hypot(x,z),n=Math.sin(x*.033+z*.021)*2.2+Math.sin(z*.054-x*.012)*1.4+Math.sin(x*.071+z*.048)*.42;
 const hill=(cx,cz,h,w)=>h*Math.exp(-((x-cx)**2+(z-cz)**2)/(w*w));
 let y=2.7+n+hill(85,-100,14,63)+hill(-130,-145,18,70)+hill(145,110,12,65);
 y=Math.max(.15,y)*smooth(3,30,d);
 const r=lakeRadius(x,z);
 y=lerp(-4.6+3.3*r*r,y,smooth(.82,1.12,r));
 return lerp(y,y*.78,1-smooth(1.4,4.5,trailDistance(x,z)));
}
export const dry=(x,z)=>height(x,z)>LAKE.level+.20;
export function forestDensity(x,z){return smooth(10,14,courseClearance(x,z))*smooth(1.02,1.21,patrolClearance(x,z))*smooth(14,36,Math.hypot(x,z))*smooth(3,8,trailDistance(x,z))*smooth(1.04,1.22,lakeRadius(x,z))*(.50+.50*Math.sin(x*.06+Math.sin(z*.035))**2)}
