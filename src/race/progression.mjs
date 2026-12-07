export const STORAGE_KEY='taliin-tuurai.progress.v1';
export const EMPTY={version:1,races:0,finishes:0,wins:0,podiums:0,xp:0,coins:0,best:{easy:null,normal:null,hard:null},perfectHits:0,achievements:[],lastRaceId:null};
export function sanitize(v){if(!v||v.version!==1)return structuredClone(EMPTY);const p=structuredClone(EMPTY);for(const k of ['races','finishes','wins','podiums','xp','coins','perfectHits'])p[k]=Number.isFinite(v[k])?Math.max(0,Math.floor(v[k])):0;for(const k of Object.keys(p.best))p.best[k]=Number.isFinite(v.best?.[k])&&v.best[k]>0?v.best[k]:null;p.achievements=Array.isArray(v.achievements)?v.achievements.filter(x=>typeof x==='string').slice(0,30):[];p.lastRaceId=typeof v.lastRaceId==='string'?v.lastRaceId:null;return p}
export function loadProgress(storage){try{return sanitize(JSON.parse(storage.getItem(STORAGE_KEY)))}catch{return structuredClone(EMPTY)}}
export function saveProgress(storage,p){try{storage.setItem(STORAGE_KEY,JSON.stringify(sanitize(p)));return true}catch{return false}}
export function horseStats(p){const level=1+Math.floor(p.xp/150);return {level,speed:Math.min(100,70+level*2),endurance:Math.min(100,72+level*2),handling:Math.min(100,75+level)}}
export function awardRace(previous,final,raceId,difficulty){
 const p=sanitize(previous);if(!raceId||p.lastRaceId===raceId||final?.phase!=='finished')return {progress:p,reward:null};
 const runner=final.standings?.find(r=>r.id===0);if(!runner)return {progress:p,reward:null};
 const finished=runner.finishTime!==null&&!runner.dnf,place=final.place,hit=runner.rhythmHits||0,mult=difficulty==='hard'?1.5:difficulty==='easy'?.75:1;
 const xp=Math.round((finished?(30+(9-place)*9):5)*mult+Math.min(20,hit)),coins=finished?Math.round((9-place)*12*mult):0;
 p.races++;p.xp+=xp;p.coins+=coins;p.perfectHits+=hit;p.lastRaceId=raceId;if(finished){p.finishes++;if(place===1)p.wins++;if(place<=3)p.podiums++;if(Object.hasOwn(p.best,difficulty))p.best[difficulty]=Math.min(p.best[difficulty]??Infinity,runner.finishTime)}
 const achievements=[['first-finish',p.finishes>=1],['first-win',p.wins>=1],['podium',p.podiums>=1],['rhythm-10',p.perfectHits>=10],['veteran',p.finishes>=10],['hard-win',finished&&place===1&&difficulty==='hard']];
 const unlocked=[];for(const [id,ok] of achievements)if(ok&&!p.achievements.includes(id)){p.achievements.push(id);unlocked.push(id)}
 return {progress:p,reward:{xp,coins,unlocked,finished,place}};
}
