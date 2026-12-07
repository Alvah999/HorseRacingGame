import {height,dry} from '../world/terrain.mjs';
export const DRIVE_KEYS=[{name:'forward',keys:['KeyW','w','W']},{name:'back',keys:['KeyS','s','S']},{name:'left',keys:['KeyA','a','A']},{name:'right',keys:['KeyD','d','D']},{name:'sprint',keys:['ShiftLeft','ShiftRight','Shift']},{name:'rhythm',keys:['Space',' ']}];
export const initialDrive=()=>({x:0,z:0,y:0,yaw:0,pitch:0,speed:0,distance:0});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const toward=(a,b,d)=>a<b?Math.min(a+d,b):Math.max(a-d,b);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function stepDrive(p,keys,dt){
 const t=clamp(dt,0,.1);
 const f=!!keys.forward,b=!!keys.back;
 // W accelerates, S brakes then backs slowly; release coasts to a stop.
 let target=f&&!b?10.5:b&&!f?(p.speed>.08?0:-1.2):0;
 const accel=f&&p.speed>=0&&!b?2.9:b?5.6:2.4;
 let speed=toward(p.speed,target,accel*t);
 const turn=(keys.left?1:0)-(keys.right?1:0);
 const yaw=wrap(p.yaw+turn*(Math.abs(speed)<.15?.75:1.36/(1+Math.abs(speed)*.065))*t);
 const dx=Math.sin(yaw),dz=Math.cos(yaw);
 let x=p.x+dx*speed*t,z=p.z+dz*speed*t;
 // Keep the rider on dry terrain and inside the generated scene.
 if(Math.abs(x)>165||Math.abs(z)>165||!dry(x,z)||!dry(x+dx*Math.sign(speed)*.65,z+dz*Math.sign(speed)*.65)){x=p.x;z=p.z;speed=0}
 const y=height(x,z),pitch=-Math.atan2(height(x+dx*.7,z+dz*.7)-height(x-dx*.7,z-dz*.7),1.4);
 return {x,z,y,yaw,pitch,speed,distance:p.distance+Math.hypot(x-p.x,z-p.z)};
}
