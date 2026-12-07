import {createRace,startRace,stepRace,snapshot} from './engine.mjs';
import {advanceClock,makeClock} from './clock.mjs';
let race=createRace(),keys={},paused=false,replay=false,replayTime=0,replayFrame=0,record=[],sampleTime=0,lastPost=0;
const clock=makeClock(performance.now());
function recordFrame(){record.push({at:sampleTime,state:race});}
function emit(){const display=replay?(record[Math.min(replayFrame,record.length-1)]?.state||race):race;postMessage({type:'state',race:display,status:{...snapshot(display),phase:replay?'replay':race.phase,paused,replayTime,replayDuration:record.at(-1)?.at||0,canReplay:race.phase==='finished'&&record.length>1,final:race.phase==='finished'?snapshot(race):null}})}
function pause(){paused=true;keys={};clock.acc=0;clock.last=performance.now();emit()}
function resume(){paused=false;keys={};clock.acc=0;clock.last=performance.now();emit()}
onmessage=({data:m})=>{
 if(m.type==='input'){if(!paused&&!replay)keys=m.keys||{};return}
 if(m.type==='configure'&&race.phase==='ready'){race=createRace({difficulty:m.difficulty,seed:m.seed});emit();return}
 if(m.type==='start'&&race.phase==='ready'){race=startRace(race);paused=false;keys={};record=[];sampleTime=0;recordFrame();clock.last=performance.now();clock.acc=0}
 if(m.type==='pause'&&(race.phase==='running'||race.phase==='countdown'||replay)){pause();return}
 if(m.type==='resume'&&paused){resume();return}
 if(m.type==='replay'&&race.phase==='finished'&&record.length>1){replay=true;paused=false;replayTime=0;replayFrame=0;keys={};clock.last=performance.now();clock.acc=0}
 if(m.type==='stopReplay'){replay=false;paused=false;keys={};}
 emit()
};
setInterval(()=>{
 const now=performance.now();const active=!paused&&(replay||race.phase==='countdown'||race.phase==='running'||(race.phase==='finished'&&race.runners.some(r=>r.finishTime!==null&&!r.cleared)));
 if(advanceClock(clock,now,active,dt=>{
  if(replay){replayTime+=dt;while(replayFrame+1<record.length&&record[replayFrame+1].at<=replayTime)replayFrame++;if(replayFrame>=record.length-1){replayTime=record.at(-1).at;paused=true}return}
  const prev=race.phase;race=stepRace(race,keys,dt);sampleTime+=dt;
  if(!record.length||sampleTime-record.at(-1).at>=.1-1e-8||prev!==race.phase)recordFrame();
 })) {pause();return}
 if(now-lastPost>=66){lastPost=now;emit()}
},1000/60);
emit();
