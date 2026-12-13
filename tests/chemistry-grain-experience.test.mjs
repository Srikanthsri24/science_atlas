import test from 'node:test';import assert from 'node:assert/strict';import {loadTs} from './load-ts.mjs';
const {grainExperience,grainStudioGuide,grainChapter}=await loadTs('src/lib/chemistry/studio/grainExperience.ts');
test('cinematic time is continuous, monotone and explicitly holds inspection at 15 model seconds',()=>{
 const expected=[[0,0],[10,0],[40,15],[50,15],[60,15],[90,300],[110,300]];for(const[t,m]of expected)assert.equal(grainStudioGuide(t).timeS,m);
 let prev=0;for(let i=0;i<=1100;i++){const f=grainStudioGuide(i/10);assert.ok(f.timeS>=prev);assert.ok(f.timeS<=300);prev=f.timeS;if(i>=400&&i<600){assert.equal(f.inspect,true);assert.equal(f.timeS,15)}}
 for(const t of [10,40,60,90])assert.ok(Math.abs(grainStudioGuide(t-1e-6).timeS-grainStudioGuide(t+1e-6).timeS)<2e-5);
 assert.deepEqual([0,10,40,60,90,110].map(grainChapter),[0,1,2,3,4,4]);assert.throws(()=>grainStudioGuide(NaN));
});
test('common-magnification cube volumes agree with the conserved sugar masses',()=>{
 for(const a of [8,64,216,512,1000])for(const b of [8,64,216,512,1000])for(const t of [0,15,60,180,300]){
  const s=grainExperience(a,b,t);for(const c of s.cells){assert.ok(Math.abs(1.59*c.grainCount*c.sideCm**3-c.solidG)<1e-9);assert.ok(Math.abs(c.solidG+c.dissolvedG-10)<1e-12);assert.ok(c.initialSideCm<=s.maxInitialSideCm);assert.equal(c.dissolvedFraction,c.dissolvedG/10)}
  const end=s.trace.at(-1);assert.equal(end.time,t);assert.equal(end.a,s.a.dissolvedG);assert.equal(end.b,s.b.dissolvedG);assert.ok(s.trace.every(x=>x.time<=t));
 }
});
test('default initial area and common-target time ratios are both four, not every instantaneous rate ratio',()=>{
 const initial=grainExperience(8,512,0);assert.ok(Math.abs(initial.initialAreaRatioBOverA-4)<1e-12);assert.ok(Math.abs(initial.timeRatioAOverB-4)<1e-12);
 const later=grainExperience(8,512,100);assert.equal(later.b.rateGS,0);assert.ok(later.a.rateGS>0);
});
