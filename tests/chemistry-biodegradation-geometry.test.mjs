import test from'node:test';import assert from'node:assert/strict';import{loadTs}from'./load-ts.mjs';
const G=await loadTs('src/lib/chemistry/biodegradationGeometry.ts'),M=await loadTs('src/lib/chemistry/biodegradation.ts');
test('paired vessels and encoded carbon pools fit both presentation envelopes',()=>{
 for(const portrait of [false,true])for(const days of [0,28,60])for(const initialCarbonMg of [0,20]){
  const g=G.biodegradationGeometry({...M.defaultBiodegradation,days,initialCarbonMg},portrait,90);
  assert.equal(g.vessels.length,2);
  for(const v of g.vessels){for(const p of [v.base,v.trap,v.gauge,...v.inlet,...v.outlet,...v.pools.map(p=>p.base)])p.forEach((n,i)=>assert.ok(n>=g.bounds.min[i]&&n<=g.bounds.max[i]));for(const p of v.pools)assert.ok(p.height>=0&&p.height<=3);assert.ok(v.gaugeHeight>=0&&v.gaugeHeight<=4);}
 }
});
test('three-minute guide distinguishes fragmentation, respiration and a biased CO2 account',()=>{
 assert.equal(G.biodegradationGuideDuration,180);
 for(let t=0;t<=180;t+=.5)assert.doesNotThrow(()=>M.biodegradationState(G.biodegradationGuide(t).inputs));
 const inactive=M.biodegradationState(G.biodegradationGuide(119).inputs),active=M.biodegradationState(G.biodegradationGuide(59).inputs),biased=M.biodegradationState(G.biodegradationGuide(180).inputs);
 assert.equal(inactive.lanes[0].respiredMgC,0);assert.ok(inactive.lanes[0].fineMgC>9);assert.ok(active.lanes[0].respiredMgC>active.lanes[1].respiredMgC);assert.equal(biased.lanes[0].fineMgC,0);assert.equal(biased.lanes[0].blankMg,9);
 for(const t of [-1,181,NaN])assert.throws(()=>G.biodegradationGuide(t));
});
