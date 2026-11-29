import test from 'node:test';import assert from 'node:assert/strict';import{loadTs}from './load-ts.mjs';
const M=await loadTs('src/lib/chemistry/oilCleanupGeometry.ts'),C=await loadTs('src/lib/chemistry/oilCleanup.ts'),T=await loadTs('src/lib/chemistry/tiltedBeaker.ts');
const near=(a,b,t=1e-7)=>assert.ok(Math.abs(a-b)<=t,`${a} vs ${b}`);
test('all guide frames conserve donor phases and pour within the receiver opening',()=>{
 for(let seconds=0;seconds<=180;seconds+=.5)for(const portrait of [false,true]){
  const f=M.oilCleanupGuide(seconds),g=M.oilCleanupGeometry(f.inputs,portrait,seconds,f.preTilt,f.pouring),d=g.donor,r=g.receiver;
  near(T.volumeBelowHorizontal(d.angle,d.waterLevel-d.base[1]),d.waterMl);near(T.volumeBelowHorizontal(d.angle,d.totalLevel-d.base[1]),d.totalMl);
  near(r.waterHeight*Math.PI*9,r.waterMl);near(r.totalHeight*Math.PI*9,r.waterMl+r.oilMl);
  if(f.inputs.pourMl>0){near(d.lip[1],d.totalLevel);assert.ok(Math.abs(d.lip[0]-r.base[0])<r.radius);assert.ok(d.lip[1]>r.base[1]+r.height);}
  if(f.inputs.pickup>=.25&&f.inputs.pickup<=.65)assert.ok(g.material[1]>d.base[1]+d.height);
 }
});
test('guide has real contact, recovery, weighing, tilt, oil pour and water carryover stages',()=>{
 assert.equal(M.oilCleanupGuideDuration,180);
 assert.equal(M.oilCleanupGuide(0).inputs.minutes,0);assert.equal(M.oilCleanupGuide(60).inputs.pickup,0);
 assert.equal(M.oilCleanupGuide(90).inputs.pickup,1);assert.equal(M.oilCleanupGuide(115).inputs.pourMl,0);
 assert.ok(M.oilCleanupGuide(115).preTilt>0);assert.equal(M.oilCleanupGuide(125).inputs.pourMl,0);
 const ideal=C.oilCleanupState(M.oilCleanupGuide(155).inputs),over=C.oilCleanupState(M.oilCleanupGuide(180).inputs);
 near(ideal.receiverWaterMl,0);near(over.receiverWaterMl,10);assert.ok(over.oilReceiverPercent<ideal.oilReceiverPercent);
 assert.equal(M.oilCleanupGuide(180).pouring,false);
});
test('preparatory tilt changes pose without removing liquid and static scenes invent no flow',()=>{
 const q={...C.defaultOilCleanup,pickup:1};const a=M.oilCleanupGeometry(q),b=M.oilCleanupGeometry(q,false,0,1);
 assert.equal(a.donor.totalMl,b.donor.totalMl);near(b.donor.lip[1],b.donor.totalLevel);assert.equal(b.flowing,false);
 assert.throws(()=>M.oilCleanupGeometry(C.defaultOilCleanup,false,0,1));assert.throws(()=>M.oilCleanupGeometry(q,false,0,0,true));
 for(const t of [-1,181,NaN])assert.throws(()=>M.oilCleanupGuide(t));
});
test('partial material recovery keeps the remaining inventory visibly in contact',()=>{
 for(const pickup of [0,.01,.25,.5,.75,.99,1]){
  const g=M.oilCleanupGeometry({...C.defaultOilCleanup,pickup});assert.equal(g.materialVisible,pickup>0);assert.equal(g.immersedMaterialVisible,pickup<1);
  near(g.materialScale**3+g.immersedMaterialScale**3,C.defaultOilCleanup.sorbentG/3,1e-12);
  near(g.immersedMaterial[0],g.donor.base[0]);
 }
});
