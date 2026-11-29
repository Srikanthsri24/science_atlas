import test from'node:test';import assert from'node:assert/strict';import{loadTs}from'./load-ts.mjs';
const M=await loadTs('src/lib/chemistry/oilCleanup.ts'),q=M.defaultOilCleanup,near=(a,b,t=2e-12)=>assert.ok(Math.abs(a-b)<=t,`${a} vs ${b}`);
test('surface retention remains finite and is not oil destruction',()=>{
 let prior=0;for(const minutes of [0,.001,1,10,20,30]){const s=M.oilCleanupState({...q,minutes});assert.ok(s.retainedOilG>=prior);prior=s.retainedOilG;assert.ok(s.retainedOilG<=s.endpointOilG);near(s.retainedOilG+s.freeOilG,s.initialOilG);assert.equal(s.recoveredOilG,0);assert.equal(s.balanceWetG,null);}
});
test('oil,water and dry material close independently during pickup and decantation',()=>{
 for(const oilMl of [0,10,30])for(const sorbentG of [0,1,3])for(const filmMlG of [0,3])for(const pickup of [0,.5,1])for(const pourMl of pickup===1?[0,5,50,180]:[0]){
  const s=M.oilCleanupState({...q,oilMl,sorbentG,filmMlG,pickup,pourMl});near(s.oilAfterG,s.initialOilG);near(s.waterAfterMl,q.waterMl);near(s.dryAfterG,sorbentG);
  for(const key of ['donorOilMl','donorWaterMl','receiverOilMl','receiverWaterMl'])assert.ok(s[key]>=0,key);near(s.donorOilMl+s.donorWaterMl+s.actualPourMl,s.availableMl);
 }
});
test('top-decantation collects oil before water and over-pouring lowers oil fraction',()=>{
 const pure=M.oilCleanupState({...q,sorbentG:0,pickup:1,pourMl:10}),over=M.oilCleanupState({...q,sorbentG:0,pickup:1,pourMl:20});assert.equal(pure.receiverOilMl,10);assert.equal(pure.receiverWaterMl,0);assert.equal(pure.oilReceiverPercent,100);assert.equal(over.receiverOilMl,10);assert.equal(over.receiverWaterMl,10);assert.equal(over.oilReceiverPercent,50);assert.equal(over.totalRecoveredPercent,100);
 const empty=M.oilCleanupState({...q,pickup:1,pourMl:180});near(empty.actualPourMl,empty.availableMl);near(empty.donorOilMl+empty.donorWaterMl,0);assert.ok(empty.unfilledRequestMl>0);
});
test('water film biases wet-minus-dry oil inference and incomplete recovery cannot be weighed',()=>{
 const s=M.oilCleanupState({...q,pickup:1});near(s.apparentOilGainG-s.correctedOilGainG,1);near(s.balanceWetG,q.sorbentG+s.recoveredOilG+1);assert.equal(M.oilCleanupState({...q,pickup:.9}).balanceWetG,null);
 const control=M.oilCleanupState({...q,oilMl:0,pickup:1});assert.equal(control.correctedOilGainG,0);assert.equal(control.apparentOilGainG,1);assert.equal(control.surfaceRecoveredPercent,null);assert.equal(control.totalRecoveredPercent,null);assert.equal(control.oilReceiverPercent,null);
});
test('zero dose,capacity and approach rate invent no captured oil',()=>{
 for(const extra of [{sorbentG:0},{capacityGG:0},{rateMin:0},{minutes:0}]){const s=M.oilCleanupState({...q,...extra,pickup:1});assert.equal(s.retainedOilG,0);near(s.freeOilMl,q.oilMl);}
});
test('complete top pouring transfers exact phase stocks without a phantom remaining film',()=>{
 let seed=133;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<1000;i++){const s=M.oilCleanupState({...q,waterMl:50+100*random(),oilMl:30*random(),sorbentG:3*random(),capacityGG:10*random(),rateMin:.3*random(),minutes:30*random(),filmMlG:3*random(),pickup:1,pourMl:180});assert.equal(s.donorWaterMl,0);assert.equal(s.donorOilMl,0);near(s.oilAfterG,s.initialOilG);near(s.waterAfterMl,s.inputs.waterMl);}
});
test('invalid and out-of-order operations are rejected',()=>{
 for(const extra of [{waterMl:0},{oilMl:31},{sorbentG:-1},{capacityGG:NaN},{rateMin:1},{minutes:31},{filmMlG:4},{pickup:2},{pourMl:181},{pickup:.9,pourMl:1}])assert.throws(()=>M.oilCleanupState({...q,...extra}));assert.throws(()=>M.validateOilCleanup(null));
});
