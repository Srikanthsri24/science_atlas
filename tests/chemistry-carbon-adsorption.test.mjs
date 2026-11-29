import test from'node:test';import assert from'node:assert/strict';import{loadTs}from'./load-ts.mjs';
const M=await loadTs('src/lib/chemistry/carbonAdsorption.ts'),q=M.defaultCarbonAdsorption;
const near=(a,b,t=2e-11)=>assert.ok(Math.abs(a-b)<=t,`${a} vs ${b}`);
test('finite equilibrium satisfies an independently bisected batch balance',()=>{
 for(const carbonG of [0,.01,.5,5])for(const capacityMgG of [0,20,40])for(const affinityLMg of [0,.001,.04,.2])for(const initialMgL of [0,1,40,100]){
  const s=M.carbonAdsorptionState({...q,carbonG,capacityMgG,affinityLMg,initialMgL});let low=0,high=initialMgL;
  for(let i=0;i<100;i++){const c=(low+high)/2,r=c*q.volumeMl/1000+carbonG*capacityMgG*affinityLMg*c/(1+affinityLMg*c);if(r>s.initialDyeMg)high=c;else low=c;}
  near(s.equilibriumMgL,(low+high)/2);near(s.equilibriumBalanceMg,s.initialDyeMg);assert.ok(s.equilibriumAdsorbedMg<=Math.min(s.siteCapacityMg,s.initialDyeMg)+1e-12);
 }
});
test('contact approaches a finite endpoint without destroying or overfilling dye',()=>{
 let prior=0;
 for(const minutes of [0,1e-8,1,10,30,60]){const s=M.carbonAdsorptionState({...q,minutes});assert.ok(s.adsorbedMg>=prior);prior=s.adsorbedMg;near(s.dissolvedMg+s.adsorbedMg,s.initialDyeMg);assert.ok(s.dissolvedMg>0);assert.ok(s.occupiedFraction>=0&&s.occupiedFraction<=1);}
 const zero=M.carbonAdsorptionState({...q,rateMin:0});assert.equal(zero.adsorbedMg,0);assert.equal(zero.dissolvedMg,zero.initialDyeMg);
});
test('ideal separation closes liquid, carbon and dye accounts at every transfer fraction',()=>{
 for(const transfer of [0,.001,.25,.5,1]){const s=M.carbonAdsorptionState({...q,transfer});near(s.donorMl+s.receiverMl,q.volumeMl);near(s.donorCarbonG+s.filterCarbonG,q.carbonG);near(s.dyeAfterMg,s.initialDyeMg);if(transfer===0){assert.equal(s.filtrateMgL,null);assert.equal(s.absorbance,null);assert.equal(s.transmissionPercent,null)}else{near(s.receiverDissolvedMg/(s.receiverMl/1000),s.filtrateMgL);assert.ok(s.transmissionPercent>0&&s.transmissionPercent<=100);}}
});
test('zero preparation and unavailable capacities stay distinct from a clean-filtrate reading',()=>{
 const noCarbon=M.carbonAdsorptionState({...q,carbonG:0,transfer:1});assert.equal(noCarbon.adsorbedMg,0);assert.equal(noCarbon.loadingMgG,null);assert.equal(noCarbon.occupiedFraction,null);assert.equal(noCarbon.filtrateMgL,40);
 for(const extra of [{affinityLMg:0},{capacityMgG:0}])assert.equal(M.carbonAdsorptionState({...q,...extra}).adsorbedMg,0);
 const pure=M.carbonAdsorptionState({...q,initialMgL:0,transfer:1});assert.equal(pure.removalPercent,null);assert.equal(pure.filtrateMgL,0);assert.equal(pure.absorbance,0);assert.equal(pure.transmissionPercent,100);
});
test('more reference carbon lowers equilibrium concentration without inventing removal',()=>{
 const a=M.carbonAdsorptionState({...q,carbonG:.1}),b=M.carbonAdsorptionState({...q,carbonG:2});assert.ok(b.equilibriumMgL<a.equilibriumMgL);assert.ok(b.equilibriumAdsorbedMg>a.equilibriumAdsorbedMg);assert.ok(b.equilibriumAdsorbedMg<b.initialDyeMg);
});
test('invalid adsorption preparations cannot enter the model',()=>{
 for(const extra of [{volumeMl:0},{initialMgL:-1},{carbonG:6},{capacityMgG:NaN},{affinityLMg:1},{rateMin:-1},{minutes:61},{transfer:2}])assert.throws(()=>M.carbonAdsorptionState({...q,...extra}));assert.throws(()=>M.validateCarbonAdsorption(null));
});
