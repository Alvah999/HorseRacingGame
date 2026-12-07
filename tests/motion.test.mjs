import test from 'node:test';import assert from 'node:assert/strict';import {gait,cadence,approach,phaseTime} from '../src/motion.mjs';
test('gait acceleration',()=>{assert.equal(gait(0),'Idle');assert.equal(gait(1),'Walk');assert.equal(gait(4),'Trot');assert.equal(gait(10),'Gallop')});
test('gait deceleration',()=>assert.equal(gait(0,'Gallop'),'Idle'));
test('hysteresis',()=>assert.equal(gait(2.4,'Walk'),'Walk'));
test('bounded cadence',()=>{assert.equal(cadence('Gallop',99),1.45);assert.equal(cadence('Walk',0),.65)});
test('idle cadence',()=>assert.equal(cadence('Idle',10),1));
test('smoothing',()=>{assert.ok(approach(0,10,.1)>0);assert.ok(approach(0,10,.1)<10);assert.equal(approach(4,8,0),4)});
test('phase alignment',()=>assert.equal(phaseTime(.25,1,2),.5));
test('wrap phase',()=>assert.equal(phaseTime(2.25,1,2),.5));
