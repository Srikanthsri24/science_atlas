import test from'node:test';import assert from'node:assert/strict';import{loadTs}from'./load-ts.mjs';
const M=await loadTs('src/lib/chemistry/biodegradation.ts'),q=M.defaultBiodegradation;
const near=(a,b,t=1e-10)=>assert.ok(Math.abs(a-b)<=t,`${a} vs ${b}`);
test('physical fragmentation redistributes carbon without biological mineralization',()=>{
 const s=M.biodegradationState({...q,activity:0,days:60});
 for(const r of s.lanes){near(r.coarseMgC+r.fineMgC,10);assert.ok(r.fineMgC>9);assert.equal(r.biomassMgC,0);assert.equal(r.respiredMgC,0);assert.equal(r.netCapturedMg,0);assert.equal(r.grossCapturedMg,3);assert.equal(r.mineralizedPercent,0);}
});
test('both references close carbon and CO2 capture accounts across supported controls',()=>{
 for(const days of [0,1e-8,1,28,60])for(const activity of [0,.01,.5,1])for(const fragmentDay of [0,.3])for(const biomassYield of [0,.4,.6])for(const turnoverDay of [0,.001,.03,.08]){
  const s=M.biodegradationState({...q,days,activity,fragmentDay,biomassYield,turnoverDay});
  for(const r of s.lanes){for(const key of ['coarseMgC','fineMgC','biomassMgC','respiredMgC','netCapturedMg','uncapturedMg'])assert.ok(r[key]>=0&&Number.isFinite(r[key]),key);near(r.carbonAfterMgC,10,2e-13);near(r.netCapturedMg+r.uncapturedMg,r.co2Mg,2e-13);near(r.mineralizedPercent,r.respiredMgC*10);}
 }
});
test('changing only physical fragmentation leaves biomass and respiratory curves unchanged',()=>{
 const a=M.biodegradationState({...q,fragmentDay:0}),b=M.biodegradationState({...q,fragmentDay:.3});
 for(let i=0;i<2;i++){assert.ok(a.lanes[i].coarseMgC>b.lanes[i].coarseMgC);for(const key of ['substrateMgC','biomassMgC','respiredMgC','co2Mg','mineralizedPercent'])assert.equal(a.lanes[i][key],b.lanes[i][key]);}
});
test('stable convolution agrees with independent Simpson integration at equal and nearby rates',()=>{
 for(const k of [0,.001,.03,.12])for(const d of [0,k,k+1e-12,.08])for(const t of [0,1e-8,28,60]){
  const n=2000,h=t/n;let value=0;
  for(let i=0;i<=n;i++){const u=i*h;value+=(i===0||i===n?1:i%2?4:2)*Math.exp(-k*u)*Math.exp(-d*(t-u));}
  near(M.carbonConvolution(k,d,t),value*h/3,2e-11);
 }
});
test('zero carbon has undefined normalized readings and captured CO2 needs both corrections',()=>{
 for(const r of M.biodegradationState({...q,initialCarbonMg:0}).lanes){assert.equal(r.mineralizedPercent,null);assert.equal(r.apparentCapturedPercent,null);assert.equal(r.grossPercent,null);assert.equal(r.co2Mg,0);near(r.grossCapturedMg,1.4,1e-14);}
 for(const r of M.biodegradationState(q).lanes){near((r.grossCapturedMg-r.blankMg)/q.capture,r.correctedCo2Mg);near(r.apparentCapturedPercent,q.capture*r.mineralizedPercent);assert.ok(r.biomassMgC>0);assert.ok(r.respiredMgC<r.consumedMgC);}
 assert.ok(M.biodegradationState(q).lanes[0].mineralizedPercent>M.biodegradationState(q).lanes[1].mineralizedPercent);
});
test('invalid controls never enter the biological reference model',()=>{
 for(const extra of [{days:61},{activity:-1},{fragmentDay:.31},{biomassYield:1},{turnoverDay:NaN},{capture:0},{blankMgDay:1},{initialCarbonMg:Infinity}])assert.throws(()=>M.biodegradationState({...q,...extra}));
 assert.throws(()=>M.validateBiodegradation(null));assert.throws(()=>M.carbonConvolution(-1,1,1));
});
