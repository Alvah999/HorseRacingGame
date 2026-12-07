import {COURSE_LENGTH,GATES,LANE_OFFSETS,sampleCourse} from './course.mjs';
import {height} from '../world/terrain.mjs';
import {terrainEffect,draftingFactor,rhythmStep,choosePace,DIFFICULTIES,validDifficulty} from './gameplay.mjs';
export const RACE_LIMIT=180, COUNTDOWN=3, MIN_GAP=3.15, MIN_LATERAL=1.25;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const toward=(a,b,amount)=>a<b?Math.min(a+amount,b):Math.max(a-amount,b);
const profiles=[
 {mn:'Та',en:'You',pace:10.2,burst:100,reserve:0,color:'#ffffff'},
 {mn:'Хүлэг',en:'Khuleg',pace:9.5,burst:70,reserve:24,color:'#78634c'},
 {mn:'Салхи',en:'Salkhi',pace:8.8,burst:115,reserve:36,color:'#b2a090'},
 {mn:'Аянга',en:'Ayanga',pace:10.1,burst:55,reserve:14,color:'#bc8552'},
 {mn:'Шонхор',en:'Shonkhor',pace:9.2,burst:100,reserve:30,color:'#9c9f9f'},
 {mn:'Тэнгэр',en:'Tenger',pace:8.4,burst:125,reserve:42,color:'#9b7048'},
 {mn:'Эрдэнэ',en:'Erdene',pace:9.8,burst:80,reserve:20,color:'#d1b184'},
 {mn:'Хурд',en:'Khurd',pace:9.0,burst:145,reserve:33,color:'#604a37'}
];
export const RACERS=profiles;
const startLanes=[3,0,1,2,4,5,6,7];
export function createRace(options={}){
 return {difficulty:validDifficulty(options.difficulty),seed:options.seed??7,phase:'ready',countdown:COUNTDOWN,elapsed:0,runners:profiles.map((_,id)=>({id,distance:0,lateral:LANE_OFFSETS[startLanes[id]],lane:startLanes[id],speed:0,stamina:100,exhausted:false,sprinting:false,checkpoint:0,finishTime:null,dnf:false,runout:0,coastSpeed:0,clearTime:0,cleared:false,rhythmPhase:0,rhythmHeld:false,rhythmBoost:0,rhythmCombo:0,rhythmHits:0,rhythmAttempts:0,draft:0,surface:'dirt',grade:0}))};
}
export function startRace(race){if(race.phase!=='ready')return race;return {...race,phase:'countdown'}}
export function rankRunners(runners){
 return [...runners].sort((a,b)=>{if(a.finishTime!==null&&b.finishTime!==null)return a.finishTime-b.finishTime||a.id-b.id;if(a.finishTime!==null)return -1;if(b.finishTime!==null)return 1;return b.distance-a.distance||a.id-b.id});
}
export function runnerPose(r){
 const p=sampleCourse(r.distance,r.lateral);if(r.finishTime!==null){const f=sampleCourse(COURSE_LENGTH,r.lateral);p.x=f.x+f.dx*(r.runout||0);p.z=f.z+f.dz*(r.runout||0);p.dx=f.dx;p.dz=f.dz;p.yaw=f.yaw;}const y=height(p.x,p.z);
 return {...p,y,pitch:-Math.atan2(height(p.x+p.dx*.7,p.z+p.dz*.7)-height(p.x-p.dx*.7,p.z-p.dz*.7),1.4),speed:r.finishTime!==null?r.coastSpeed:r.speed,distance:r.distance};
}
// All racers use this exact stamina and acceleration function.
export function stepRunner(r,input,dt,elapsed,limit=Infinity,maxDistance=Infinity){
 if(r.finishTime!==null||r.dnf)return r;
 const t=clamp(dt,0,.1);
 let stamina=r.stamina, exhausted=r.exhausted;
 if(exhausted&&stamina>=16)exhausted=false;
 if(stamina<=.01)exhausted=true;
 const sprint=!!input.sprint&&!!input.forward&&!input.back&&!exhausted&&stamina>0;
 const terrain=terrainEffect(r.distance,r.lateral),draft=input.draft??0,rhythm=rhythmStep(r,!!input.rhythm,t,!!input.assist),bonus=rhythm.rhythmBoost>0&&!exhausted;
 const cap=(exhausted?5.2:sprint?14.2:10.2)*terrain.speed*(bonus?1.035:1);
 const requested=input.forward&&!input.back?Math.min(cap,(input.pace??(sprint?14.2:10.2))*terrain.speed*(bonus?1.035:1)):0;
 const target=Math.min(requested,limit),accel=input.back?6:target>r.speed?3.1*terrain.grip*(bonus?1.16:1):2.6;
 const speed=toward(r.speed,target,accel*t);
 if(sprint&&speed>6.2)stamina-=6.0*t*terrain.effort*(1-.28*draft)*(bonus?.85:1);
 else if(speed>8.1)stamina-=.9*t*terrain.effort*(1-.35*draft)*(bonus?.85:1);
 else if(speed<6.5)stamina+=(speed<1?4.0:2.4)*t;
 else stamina-=.18*t*terrain.effort*(1-.35*draft);
 stamina=clamp(stamina,0,100);if(stamina<=.01)exhausted=true;
 const lateral=toward(r.lateral,LANE_OFFSETS[input.lane??r.lane],3.1*t);
 const nextDistance=Math.max(r.distance,Math.min(COURSE_LENGTH,maxDistance,r.distance+(r.speed+speed)*.5*t));
 const appliedSpeed=nextDistance+1e-8<r.distance+(r.speed+speed)*.5*t&&nextDistance<COURSE_LENGTH?Math.min(speed,Math.max(0,(nextDistance-r.distance)/Math.max(t,1e-9))):speed;
 let checkpoint=r.checkpoint;while(checkpoint<GATES.length&&nextDistance>=GATES[checkpoint]-1e-8)checkpoint++;
 const finished=checkpoint===GATES.length&&nextDistance>=COURSE_LENGTH;
 const fraction=finished?clamp((COURSE_LENGTH-r.distance)/Math.max((r.speed+speed)*.5*t,1e-9),0,1):1;
 return {...r,...rhythm,draft,surface:terrain.surface,grade:terrain.grade,lane:input.lane??r.lane,lateral,speed:finished?0:appliedSpeed,coastSpeed:finished?speed:0,stamina,exhausted,sprinting:sprint&&!finished,checkpoint,distance:nextDistance,finishTime:finished?elapsed-t+t*fraction:null};
}
function occupied(r,lane,runners,margin=3.6){
 const lateral=LANE_OFFSETS[lane];return runners.some(o=>o.id!==r.id&&o.finishTime===null&&!o.dnf&&Math.abs(o.distance-r.distance)<margin&&Math.min(Math.abs(o.lateral-lateral),Math.abs(LANE_OFFSETS[o.lane]-lateral))<1.25);
}
function blockingSpeed(r,runners,lane){
 let cap=Infinity;for(const o of runners){if(o.id===r.id||o.finishTime!==null||o.dnf)continue;const gap=o.distance-r.distance;
  if(gap>0&&gap<6&&Math.min(Math.abs(o.lateral-r.lateral),Math.abs(o.lateral-LANE_OFFSETS[lane]))<1.2)cap=Math.min(cap,Math.max(0,o.speed+(gap-2.8)*1.2));
 }return cap;
}
function aiInput(r,runners,elapsed,race){
 const p=profiles[r.id],remaining=COURSE_LENGTH-r.distance;
 let lane=r.lane;const cap=blockingSpeed(r,runners,lane);
 if(cap<r.speed-DIFFICULTIES[race.difficulty].passing&&Math.abs(r.lateral-LANE_OFFSETS[lane])<.14){
  for(const candidate of [lane+1,lane-1])if(candidate>=0&&candidate<8&&!occupied(r,candidate,runners,5)){lane=candidate;break}
 }
 const draft=draftingFactor(r,runners),leaderGap=Math.max(...runners.map(o=>o.distance))-r.distance;
 const plan=choosePace(p,r,race.difficulty,remaining,race.seed,elapsed,leaderGap,draft);
 return {forward:true,back:false,lane,...plan,draft,assist:false};
}
// Swept lane reservations: reserve both source and destination until a lane change completes.
function envelope(r,lane=r.lane){const l=LANE_OFFSETS[lane];return [Math.min(r.lateral,l),Math.max(r.lateral,l)]}
function overlap(a,b){return a[0]<b[1]+MIN_LATERAL&&b[0]<a[1]+MIN_LATERAL}
function reserve(r,lane,reservations){if(lane===r.lane)return lane;
 const range=envelope(r,lane);for(const o of reservations){if(o.id===r.id||o.finishTime!==null||o.dnf)continue;
  if(Math.abs(o.distance-r.distance)<MIN_GAP+2.2&&overlap(range,envelope(o)))return r.lane
 }return lane
}
export function stepCoast(r,t){if(r.finishTime===null||r.cleared)return r;
 const speed=Math.max(0,r.coastSpeed-4.4*t),runout=r.runout+(r.coastSpeed+speed)*.5*t,clearTime=speed===0?r.clearTime+t:0;
 return {...r,coastSpeed:speed,runout,clearTime,cleared:clearTime>=.8};
}
export function stepRace(race,keys,dt){
 const t=clamp(dt,0,.1);if(race.phase==='ready')return race;
 if(race.phase==='finished')return {...race,runners:race.runners.map(r=>stepCoast(r,t))};
 if(race.phase==='countdown'){const countdown=Math.max(0,race.countdown-t);return {...race,countdown,phase:countdown<1e-8?'running':'countdown'}}
 const elapsed=Math.min(RACE_LIMIT,race.elapsed+t),runners=race.runners;
 const order=[...runners].sort((a,b)=>b.distance-a.distance||a.id-b.id),reservations=runners.map(r=>({...r})),updated=[];
 for(const r of order){
  if(r.finishTime!==null||r.dnf){updated[r.id]=stepCoast(r,t);continue}
  let input;
  if(r.id===0){let lane=r.lane;if(Math.abs(r.lateral-LANE_OFFSETS[lane])<.13){const dir=(keys.left?1:0)-(keys.right?1:0),next=clamp(lane+dir,0,7);if(next!==lane&&!occupied(r,next,runners))lane=next}input={forward:!!keys.forward,back:!!keys.back,sprint:!!keys.sprint,rhythm:!!keys.rhythm,draft:draftingFactor(r,runners),lane}}
  else input=aiInput(r,runners,elapsed,race);
  input.lane=reserve(r,input.lane,reservations);reservations[r.id]={...r,lane:input.lane};
  const range=envelope(r,input.lane);let bound=Infinity;
  for(const other of runners){if(other.id===r.id||other.finishTime!==null||other.dnf)continue;const ahead=updated[other.id]||other;
   if(other.distance>r.distance||(other.distance===r.distance&&other.id<r.id)){
    if(overlap(range,envelope(reservations[other.id])))bound=Math.min(bound,Math.max(r.distance,ahead.distance-MIN_GAP));
   }
  }
  updated[r.id]=stepRunner(r,input,t,elapsed,blockingSpeed(r,runners,input.lane),bound);
 }
 const done=updated.every(r=>r.finishTime!==null),timeout=elapsed>=RACE_LIMIT;
 return {...race,elapsed,phase:done||timeout?'finished':'running',runners:timeout?updated.map(r=>r.finishTime===null?{...r,dnf:true,speed:0,sprinting:false}:r):updated};
}
export function snapshot(race){
 const ranked=rankRunners(race.runners),p=race.runners[0];
 return {difficulty:race.difficulty,seed:race.seed,rhythmPhase:p.rhythmPhase,rhythmCombo:p.rhythmCombo,rhythmHits:p.rhythmHits,rhythmFeedback:p.rhythmFeedback,draft:p.draft,surface:p.surface,grade:p.grade,phase:race.phase,countdown:Math.ceil(race.countdown),elapsed:race.elapsed,total:COURSE_LENGTH,progress:p.distance,stamina:p.stamina,speed:p.finishTime!==null?p.coastSpeed:p.speed,exhausted:p.exhausted,sprinting:p.sprinting,checkpoint:p.checkpoint,playerFinish:p.finishTime,place:ranked.findIndex(r=>r.id===0)+1,standings:ranked.map(r=>({...r,name:profiles[r.id].mn,en:profiles[r.id].en}))};
}
