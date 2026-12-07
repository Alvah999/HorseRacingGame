import {COURSE,COURSE_LENGTH,sampleCourse} from '../race/course.mjs';
import {height} from '../world/terrain.mjs';
export const CROWD_COUNT=64;
export function crowdPositions(){return Array.from({length:CROWD_COUNT},(_,i)=>{const block=Math.floor(i/16),slot=i%16,d=[0,COURSE_LENGTH*.25,COURSE_LENGTH*.5,COURSE_LENGTH*.75][block]+(slot%8-3.5)*1.45,l=(slot<8?1:-1)*(COURSE.halfWidth+2.4+(slot%3)*.3),p=sampleCourse(d,l),center=sampleCourse(d);return {x:p.x,z:p.z,y:height(p.x,p.z),yaw:Math.atan2(center.x-p.x,center.z-p.z),scale:.85+(i%5)*.055}})}
export function crowdReaction(p,racers,phase){let nearest=null,dist=Infinity;for(const r of racers){if(r.cleared||r.dnf)continue;const q=sampleCourse(r.distance,r.lateral);const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<dist){dist=d;nearest=q}}const watch=nearest&&dist<30;return {yaw:watch?Math.atan2(nearest.x-p.x,nearest.z-p.z):p.yaw,cheer:phase==='running'&&dist<19?Math.max(0,1-dist/22):0}}
