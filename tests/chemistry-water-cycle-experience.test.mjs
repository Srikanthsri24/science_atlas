import test from 'node:test';import assert from 'node:assert/strict';import {loadTs} from './load-ts.mjs';
const{waterCycleExperience,waterCycleStudioGuide,waterCycleChapter}=await loadTs('src/lib/chemistry/studio/waterCycleExperience.ts');
test('guide remains continuous while the droplet inspection uses actual changing lid storage',()=>{
 for(const[t,m]of[[0,0],[10,0],[20,30],[45,150],[90,600],[110,600]])assert.equal(waterCycleStudioGuide(t).timeS,m);
 let prev=0;for(let i=0;i<=1100;i++){const f=waterCycleStudioGuide(i/10);assert.ok(f.timeS>=prev);assert.ok(f.timeS<=600);prev=f.timeS}
 const a=waterCycleStudioGuide(21),b=waterCycleStudioGuide(44);assert.equal(a.inspect,true);assert.equal(b.inspect,true);assert.ok(waterCycleExperience(1.5,35,10,60,b.timeS).lidG>waterCycleExperience(1.5,35,10,60,a.timeS).lidG);
 assert.deepEqual([0,10,20,45,90,110].map(waterCycleChapter),[0,1,2,3,4,4]);assert.throws(()=>waterCycleStudioGuide(NaN));
});
test('cumulative transfer graph is in mg, distinct from stored masses and never shows future points',()=>{
 for(const V of [1,1.5,3])for(const P of [20,35,40])for(const L of [10,20,40])for(const D of [20,50,60,120])for(const t of [0,30,150,600]){const s=waterCycleExperience(V,P,L,D,t),last=s.trace.at(-1);assert.equal(last.time,t);assert.equal(last.a,s.grossCondensedG*1000);assert.equal(last.b,s.returnedG*1000);assert.ok(Math.abs(s.poolG+s.vapourG+s.lidG-100)<1e-10);assert.ok(Math.abs(s.grossCondensedG-s.returnedG-s.lidG)<1e-10);assert.ok(Math.abs(s.grossEvaporatedG-s.vapourG-s.grossCondensedG)<1e-10);assert.ok(s.trace.every(p=>p.time<=t&&p.a<500&&p.b<=p.a+1e-10));}
});
test('fixed 500 mg graph ceiling exceeds every temperature-control steady-rate upper bound over 600 seconds',()=>{
 const psat=T=>610.8*Math.exp(17.27*T/(T+237.3));let maximum=0;
 for(let pool=20;pool<=40;pool++)for(let lid=10;lid<=40;lid++){const densityDifference=Math.max(0,psat(pool)-psat(lid))/(461.5*(pool+273.15));const mgBound=.003*.01*densityDifference/2*600*1e6;maximum=Math.max(maximum,mgBound);assert.ok(mgBound<500)}
 assert.ok(maximum>300);
});
test('warm lid eliminates condensation and drain changes storage without changing cumulative condensation',()=>{const warm=waterCycleExperience(1.5,35,35,60,600);assert.equal(warm.lidG,0);assert.equal(warm.grossCondensedG,0);assert.equal(warm.onsetS,null);const fast=waterCycleExperience(1.5,35,10,20,600),slow=waterCycleExperience(1.5,35,10,120,600);assert.equal(fast.grossCondensedG,slow.grossCondensedG);assert.ok(fast.lidG<slow.lidG);assert.ok(fast.returnedG>slow.returnedG)});
