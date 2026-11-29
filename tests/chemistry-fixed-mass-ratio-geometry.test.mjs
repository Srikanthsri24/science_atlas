import test from 'node:test';import assert from 'node:assert/strict';import {loadTs}from './load-ts.mjs';
const {fixedRatioGeometry:g}=await loadTs('src/lib/chemistry/fixedMassRatioGeometry.ts');
const {defaultFixedMassRatio:d}=await loadTs('src/lib/chemistry/fixedMassRatio.ts');
test('boats and attached samples return to their own balance before final readings become eligible',()=>{
 for(const t of [0,15,30,125,165,185,195,220]){
 const s=g({...d,seconds:t});
 for(const a of s.samples){assert.equal(a.boat[2],a.balance[2]);assert.equal(a.boat[2],a.tube[2]);if(t>=185||t<=15)assert.equal(a.boat[0],a.balance[0]);if(t>=30&&t<=165)assert.equal(a.boat[0],a.tube[0]);if(t>=15&&t<195)assert.equal(a.readout,null);}
 }
});
test('solid marker volume tracks remaining oxide and formed copper rather than linear radius',()=>{
 for(const completionB of [0,.25,.5,1]){
 const s=g({...d,completionB,seconds:220}).samples[1];
 assert.ok(Math.abs(s.oxideScale**3-d.massBG/5*(1-completionB))<1e-12);
 assert.ok(Math.abs(s.copperScale**3-d.massBG/5*completionB*63.546/79.545)<1e-12);
 }
});
test('water transit markers stay on the declared path and are absent before reaction and after collection',()=>{
 for(const seconds of [0,44.99,127,220])assert.equal(g({...d,seconds}).samples[0].packets.length,0);
 const p=g({...d,seconds:46}).samples[0].packets[0];assert.equal(p.age,1);assert.ok(p.position[0]>2.75&&p.position[0]<4.6);
 assert.equal(g({...d,massBG:0,seconds:46}).samples[1].packets.length,0);
 assert.equal(g({...d,completionB:0,seconds:46}).samples[1].packets.length,0);
});
test('swept apparatus geometry is finite, separated and bounded across valid controls',()=>{
 for(let seconds=0;seconds<=220;seconds+=.5)for(const completionB of [0,.5,1]){
 const s=g({...d,seconds,completionB});assert.equal(s.samples[1].boat[2]-s.samples[0].boat[2],4.6);
 for(const a of s.samples){for(const v of [...a.boat,...a.collector,a.oxideScale,a.copperScale,a.collectionFill,a.glow])assert.ok(Number.isFinite(v));assert.ok(a.boat[0]>=-4&&a.boat[0]<=1);assert.ok(a.collectionFill>=0&&a.collectionFill<=1);}
 }
});
