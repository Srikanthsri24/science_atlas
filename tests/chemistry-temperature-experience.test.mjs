import test from 'node:test';
import assert from 'node:assert/strict';
import {loadTs} from './load-ts.mjs';
const {temperatureExperience,temperatureTrace,temperatureChapter,temperatureDissolvingGuide}=await loadTs('src/lib/chemistry/studio/temperatureExperience.ts');
test('scene grain volume, mass readings and graph describe the same state',()=>{
 for(const a of [5,10,20,40,60])for(const b of [5,20,50,60])for(const t of [0,1,10,30,60,90,180]){
  const s=temperatureExperience(a,b,t);
  for(const c of s.cells){assert.ok(Math.abs(c.grainScale**3-c.solidG/10)<1e-12);assert.ok(Math.abs(c.solidG+c.dissolvedG-10)<1e-12);assert.ok(Math.abs(c.dissolvedFraction-c.dissolvedG/10)<1e-12)}
  const last=s.trace.at(-1);assert.equal(last.time,t);assert.equal(last.a,s.a.dissolvedG);assert.equal(last.b,s.b.dissolvedG);
  for(let i=1;i<s.trace.length;i++){assert.ok(s.trace[i].a>=s.trace[i-1].a-1e-10);assert.ok(s.trace[i].b>=s.trace[i-1].b-1e-10);assert.ok(s.trace[i].time<=t)}
 }
});
test('equal-temperature control and exchanging labels preserve the predictions',()=>{
 for(const temp of [5,20,60])for(const t of [0,10,50,180]){const s=temperatureExperience(temp,temp,t);assert.equal(s.a.dissolvedG,s.b.dissolvedG);assert.equal(s.timeRatioAOverB,1)}
 const s=temperatureExperience(10,50,30),reverse=temperatureExperience(50,10,30);assert.equal(s.a.dissolvedG,reverse.b.dissolvedG);assert.equal(s.b.dissolvedG,reverse.a.dissolvedG);
});
test('110-second guide prepares then advances the scientific clock to completion',()=>{
 assert.equal(temperatureDissolvingGuide(0).timeS,0);assert.equal(temperatureDissolvingGuide(10).timeS,0);assert.equal(temperatureDissolvingGuide(40).timeS,67.5);assert.equal(temperatureDissolvingGuide(110).timeS,180);
 assert.deepEqual([0,10,40,70,90,110].map(temperatureChapter),[0,1,2,3,4,4]);
 assert.equal(temperatureTrace(10,50,0).at(-1).time,0);
});
