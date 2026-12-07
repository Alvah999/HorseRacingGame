export function contactWeight(y,ground,vy){return Math.max(0,Math.min(1,(.20-Math.abs(y-ground))/.16))*Math.max(0,Math.min(1,(.65-Math.abs(vy))/.55))}
export function cameraFov(speed){return 43+Math.min(12,Math.max(0,speed)*.8)}
export function angularCorrection(angle){return Math.max(-.10,Math.min(.10,angle))}
