import {sampleCourse,COURSE_LENGTH} from './course.mjs';
import {height} from '../world/terrain.mjs';
export const DIFFICULTIES={easy:{pace:.88,reserve:1.15,burst:.8,passing:1.1,rhythm:.45},normal:{pace:1,reserve:1,burst:1,passing:.7,rhythm:.72},hard:{pace:1.075,reserve:.92,burst:1.18,passing:.4,rhythm:.94}};
export const validDifficulty=v=>Object.hasOwn(DIFFICULTIES,v)?v:'normal';
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function seeded(seed,id){let x=(seed^Math.imul(id+1,2654435761))>>>0;x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296}
export function surfaceAt(distance){const f=((distance%COURSE_LENGTH)+COURSE_LENGTH)%COURSE_LENGTH/COURSE_LENGTH;return f>=.37&&f<.52?'grass':f>=.72&&f<.83?'damp':'dirt'}
export function terrainEffect(distance,lateral){
 const a=sampleCourse(distance-1,lateral),b=sampleCourse(distance+1,lateral),grade=clamp((height(b.x,b.z)-height(a.x,a.z))/2,-.23,.23),surface=surfaceAt(distance);
 const grip=surface==='grass'?.96:surface==='damp'?.91:1;
 return {grade,surface,speed:clamp((1-grade*.9)*grip,.72,1.12),effort:clamp(1+Math.max(grade,0)*2.2+(surface==='grass'?.12:surface==='damp'?.21:0)-Math.max(-grade,0)*.5,.87,1.65),grip};
}
export function draftingFactor(r,runners){
 if(r.speed<4)return 0;let best=0;
 for(const o of runners){if(o.id===r.id||o.finishTime!==null||o.dnf)continue;const gap=o.distance-r.distance,side=Math.abs(o.lateral-r.lateral);
  if(gap>=3.1&&gap<=11&&side<1.2&&o.speed>=4)best=Math.max(best,(1-(gap-3.1)/7.9)*(1-side/1.2));
 }return clamp(best,0,1);
}
// An authored stride clock; uses the same nominal gait periods as the visual mixer.
export function stridePeriod(speed){return speed<.5?0:speed<2.55?1.1:speed<6.05?.72:.5/Math.min(1.45,Math.max(.65,speed/9.5))}
export function rhythmStep(r,pressed,dt,assist=false){
 const period=stridePeriod(r.speed),phase=period?((r.rhythmPhase||0)+dt/period)%1:0;
 const near=Math.min(phase,1-phase),window=.13,edge=pressed&&!r.rhythmHeld;
 let boost=Math.max(0,(r.rhythmBoost||0)-dt),combo=r.rhythmCombo||0,hits=r.rhythmHits||0,attempts=r.rhythmAttempts||0,feedback=r.rhythmFeedback||'',feedbackTime=Math.max(0,(r.rhythmFeedbackTime||0)-dt);
 if((edge||assist)&&period){attempts++;if(near<=window){hits++;combo++;boost=Math.min(1.5,.75+combo*.08);feedback='perfect'}else{combo=0;feedback='miss'}feedbackTime=.65}
 return {rhythmPhase:phase,rhythmHeld:pressed,rhythmBoost:boost,rhythmCombo:combo,rhythmHits:hits,rhythmAttempts:attempts,rhythmFeedback:feedbackTime?feedback:'',rhythmFeedbackTime:feedbackTime};
}
export function choosePace(profile,r,difficulty,remaining,seed,elapsed,leaderGap,draft){
 const d=DIFFICULTIES[validDifficulty(difficulty)],v=seeded(seed,r.id);
 const reserve=profile.reserve*d.reserve+(v-.5)*8;
 const burst=profile.burst*d.burst*(.88+v*.24);
 const conserve=r.stamina<reserve&&remaining>burst;
 const chase=leaderGap>10&&remaining<150&&r.stamina>reserve+8;
 const sprint=(remaining<burst||chase&&difficulty==='hard')&&r.stamina>8&&!r.exhausted;
 const pace=sprint?14.2:conserve?6.1:Math.min(10.2,profile.pace*d.pace+Math.sin(elapsed*.65+r.id)*.2+(v-.5)*.6+(chase?.3:0)-(draft>.45?.15:0));
 return {pace,sprint,conserve,burst,reserve};
}
