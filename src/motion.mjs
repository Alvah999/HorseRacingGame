// Provisional engineering values; not measured gait calibration.
export const GAITS=[{name:"Idle",threshold:0,nominal:0},{name:"Walk",threshold:.35,nominal:1.5},{name:"Trot",threshold:2.4,nominal:3.8},{name:"Gallop",threshold:5.9,nominal:9.5}];
export const COATS=[["Хээр","#ffffff"],["Хар","#35302c"],["Цагаан","#ffffff"],["Хонгор","#e7c297"],["Саарал","#a9a6a6"],["Зээрд","#be7043"]];
export const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export function gait(speed,previous="Idle"){const index=GAITS.findIndex(g=>g.name===previous);let next=index<0?0:index;while(next<GAITS.length-1&&speed>=GAITS[next+1].threshold+.15)next++;while(next>0&&speed<GAITS[next].threshold-.15)next--;return GAITS[next].name}
export function cadence(name,speed){const g=GAITS.find(v=>v.name===name);return g?.nominal?clamp(speed/g.nominal,.65,1.45):1}
export function approach(current,target,dt){return current+(target-current)*(1-Math.exp(-3*Math.max(0,dt)))}
export function phaseTime(oldTime,oldDuration,newDuration){return oldDuration>0&&newDuration>0?((oldTime%oldDuration+oldDuration)%oldDuration)/oldDuration*newDuration:0}
export const REQUIRED=["Idle","Walk","Trot","Canter","Gallop","Sprint","Fatigue","Recovery","Turn","Victory"];
