export const TICK=1/60;
// Elapsed monotonic wall time is accumulated without dropping render frames.
// A long suspension requires an explicit resume instead of fast-forwarding.
export function advanceClock(state,now,active,step){
 const delta=Math.max(0,(now-state.last)/1000);state.last=now;
 if(!active){state.acc=0;return false}
 if(delta>2){state.acc=0;return true}
 state.acc+=delta;while(state.acc+1e-9>=TICK){step(TICK);state.acc-=TICK}return false;
}
export function makeClock(now){return {last:now,acc:0}}
