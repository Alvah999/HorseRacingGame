import test from 'node:test';import assert from 'node:assert/strict';import {height,LAKE,dry,trailX,trailDistance,forestDensity,random} from '../src/world/terrain.mjs';
test('stationary horse stays on flat ground',()=>{for(const [x,z] of [[0,0],[1,0],[-1,-1],[0,2]])assert.equal(height(x,z),0)});
test('lake basin lies below water',()=>{assert.ok(height(LAKE.x,LAKE.z)<LAKE.level);assert.equal(dry(LAKE.x,LAKE.z),false)});
test('lake exterior is dry',()=>{assert.ok(dry(100,100))});
test('trail center is exact',()=>{for(const z of [-100,-20,0,42,100])assert.equal(trailDistance(trailX(z),z),0)});
test('trees excluded from horse origin and trail',()=>{assert.equal(forestDensity(0,0),0);assert.equal(forestDensity(trailX(80),80),0)});
test('finite deterministic terrain',()=>{for(let x=-200;x<=200;x+=20)for(let z=-200;z<=200;z+=20)assert.ok(Number.isFinite(height(x,z)));const a=random(12),b=random(12);assert.equal(a(),b())});
