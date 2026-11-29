import test from'node:test';import assert from'node:assert/strict';import{loadTs}from'./load-ts.mjs';
const G=await loadTs('src/lib/chemistry/carbonAdsorptionGeometry.ts'),M=await loadTs('src/lib/chemistry/carbonAdsorption.ts');
test('actual-volume vessels and transfer route remain inside both presentation envelopes',()=>{
 for(const portrait of [false,true])for(const volumeMl of [50,500])for(const transfer of [0,.5,1]){
  const g=G.carbonAdsorptionGeometry({...M.defaultCarbonAdsorption,volumeMl,transfer},portrait,90);
  for(const v of [g.donor,g.receiver]){assert.ok(v.liquidHeight>=0&&v.liquidHeight<v.height);assert.ok(Math.abs(Math.PI*v.radius**2*v.liquidHeight-v.liquidMl)<1e-10);}
  for(const p of [...g.tube,g.funnel,g.pump,...g.siteTiles.map(s=>s.position),...g.granules.filter(s=>s.visible).map(s=>s.position),...g.retained.filter(s=>s.visible).map(s=>s.position)])p.forEach((n,i)=>assert.ok(n>=g.bounds.min[i]&&n<=g.bounds.max[i]));
  assert.equal(g.flowing,transfer>0&&transfer<1);
  for(const p of g.granules.filter(s=>s.visible))assert.ok(p.position[1]-p.scale>=g.donor.base[1]&&p.position[1]+p.scale<=g.donor.base[1]+g.donor.liquidHeight);
  for(const p of g.drips.filter(s=>s.visible))assert.ok(p.position[1]>=g.receiver.base[1]+g.receiver.liquidHeight&&p.position[1]<=g.receiver.base[1]+14.1);
 }
});
test('three-minute guide conserves each snapshot through contact, filtration and fresh controls',()=>{
 assert.equal(G.carbonAdsorptionGuideDuration,180);
 for(let t=0;t<=180;t+=.5){const g=G.carbonAdsorptionGuide(t),s=M.carbonAdsorptionState(g.inputs);assert.ok(Math.abs(s.dyeAfterMg-s.initialDyeMg)<1e-11);}
 const contact=G.carbonAdsorptionGuide(65).inputs,read=G.carbonAdsorptionGuide(120).inputs,control=M.carbonAdsorptionState(G.carbonAdsorptionGuide(149).inputs),larger=M.carbonAdsorptionState(G.carbonAdsorptionGuide(180).inputs);
 assert.equal(contact.minutes,30);assert.equal(contact.transfer,0);assert.equal(read.transfer,1);assert.equal(control.adsorbedMg,0);assert.equal(control.filtrateMgL,40);assert.equal(larger.inputs.carbonG,2);assert.ok(larger.filtrateMgL<M.carbonAdsorptionState(read).filtrateMgL);
 for(const t of [-1,181,NaN])assert.throws(()=>G.carbonAdsorptionGuide(t));
});
