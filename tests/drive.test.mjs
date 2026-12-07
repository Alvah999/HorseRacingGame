import test from 'node:test';import assert from 'node:assert/strict';import {initialDrive,stepDrive} from '../src/characters/drive.mjs';import {height,dry,LAKE} from '../src/world/terrain.mjs';
function run(p,keys,seconds){for(let i=0;i<Math.round(seconds*60);i++)p=stepDrive(p,keys,1/60);return p}
test('W accelerates and moves in forward direction',()=>{let p=run(initialDrive(),{forward:true},3);assert.ok(p.speed>8);assert.ok(p.z>10);assert.equal(p.y,height(p.x,p.z))});
test('release coasts to rest',()=>{let p=run(initialDrive(),{forward:true},2);p=run(p,{},4);assert.equal(p.speed,0)});
test('S brakes, then backs slowly',()=>{let p=run(initialDrive(),{forward:true},2);p=run(p,{back:true},.5);assert.ok(p.speed>0&&p.speed<5.8);p=run(p,{back:true},3);assert.equal(p.speed,-1.2)});
test('A and D steer in opposite directions',()=>{let a=run(initialDrive(),{forward:true,left:true},1),d=run(initialDrive(),{forward:true,right:true},1);assert.ok(a.x>0&&d.x<0);assert.ok(a.yaw>0&&d.yaw<0)});
test('world boundary blocks movement',()=>{let p=run({...initialDrive(),z:164.8,speed:10},{forward:true},1);assert.ok(p.z<=165);assert.equal(p.speed,0)});
test('dry-ground guard blocks lake entry',()=>{let p=initialDrive();p.x=LAKE.x;p.z=LAKE.z+LAKE.rz*1.1;p.yaw=Math.PI;assert.ok(dry(p.x,p.z));p=run(p,{forward:true},8);assert.ok(dry(p.x,p.z));assert.ok(p.z>LAKE.z)});
test('fixed steps keep speed finite',()=>{let p=run(initialDrive(),{forward:true,left:true},30);for(const v of Object.values(p))assert.ok(Number.isFinite(v));assert.ok(Math.abs(p.speed)<=10.5)});
