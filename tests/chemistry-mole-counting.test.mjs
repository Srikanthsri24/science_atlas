import test from'node:test';import assert from'node:assert/strict';import{loadTs}from'./load-ts.mjs';
const m=await loadTs('src/lib/chemistry/moleCounting.ts'),d=m.defaultMoleCounting;
const near=(a,b,eps=1e-12)=>assert.ok(Math.abs(a-b)<=Math.max(eps,Math.abs(b)*2e-12),`${a} != ${b}`);
test('one mole preserves the exact SI count as an integer string for every specified material',()=>{
 for(const materialA of Object.keys(m.moleMaterials)){
 const s=m.moleCountingState({...d,materialA,comparison:'equal-amount',amountMol:1,seconds:180}),a=s.samples[0];
 assert.deepEqual(a.sourceEntityExact,{numerator:'602214076000000000000000',denominator:'1'});
 assert.deepEqual(a.currentEntityExact,a.sourceEntityExact);assert.equal(a.sourceAmountMol,1);
 }
});
test('equal mass gives reciprocal-molar-mass counts while equal positive amounts give equal entity counts',()=>{
 for(const materialA of Object.keys(m.moleMaterials))for(const materialB of Object.keys(m.moleMaterials)){
 const s=m.moleCountingState({...d,materialA,materialB,seconds:180});
 near(s.referenceEntityRatio,m.moleMaterials[materialB].molarMassGmol/m.moleMaterials[materialA].molarMassGmol);
 const e=m.moleCountingState({...d,materialA,materialB,comparison:'equal-amount',amountMol:.12345,seconds:180});
 assert.equal(e.referenceEntityRatio,1);assert.deepEqual(e.samples[0].sourceEntityExact,e.samples[1].sourceEntityExact);
 }
});
test('particle kinds and formula multiplicities distinguish molecules, networks and ionic formula units',()=>{
 const s=m.moleCountingState({...d,materialA:'water',materialB:'salt',seconds:180}),[w,n]=s.samples;
 assert.equal(w.material.entity,'molecules');assert.equal(n.material.entity,'formula units');
 near(w.constituents[0].currentCountEstimate,2*w.currentEntityEstimate,1e6);
 near(w.currentNucleiEstimate,3*w.currentEntityEstimate,1e6);
 near(n.currentIonsEstimate,2*n.currentEntityEstimate,1e6);assert.equal(w.currentIonsEstimate,null);
 assert.equal(m.moleMaterials.carbon.kind,'network solid');assert.equal(m.moleMaterials.carbon.entity,'atoms');
});
test('in-flight sample mass is not prematurely converted into received entity count',()=>{
 const s=m.moleCountingState({...d,seconds:30.5});
 assert.ok(s.releasedFraction>0);assert.equal(s.arrivedFraction,0);
 for(const a of s.samples){assert.ok(a.inFlightG>0);assert.equal(a.receivedG,0);assert.equal(a.currentEntityEstimate,0);assert.equal(a.observedEntityEstimate,null);}
});
test('final observed balances and estimates remain unavailable during transfer and settling',()=>{
 for(const seconds of [0,14.9,15,30,60,110.75,124.99]){
 const s=m.moleCountingState({...d,seconds});for(const a of s.samples){assert.equal(a.observedGrossG,null);assert.equal(a.observedAmountMol,null);assert.equal(a.observedEntityEstimate,null);assert.equal(a.balanceDisplayG,seconds<15?20:null);}
 }
 assert.ok(m.moleCountingState({...d,seconds:125}).samples.every(a=>a.observedEligible));
});
test('exact half-up readout ties use input rationals before converting to display floats',()=>{
 const s=m.moleCountingState({...d,massG:.5005,seconds:180}),a=s.samples[0];assert.equal(a.readIndex,20501);assert.equal(a.observedGrossG,20.501);assert.equal(a.observedNetG,.501);
});
test('coarse readings may obscure a nonzero reference and do not establish exact sample counts',()=>{
 const s=m.moleCountingState({...d,massG:.001,gridG:.1,seconds:180});
 assert.ok(s.samples.every(a=>a.sourceEntityEstimate>0&&a.observedEntityEstimate===0));assert.equal(s.observedEntityRatio,null);
 assert.ok(s.samples.every(a=>a.observedCountLow===0&&a.observedCountHigh>a.sourceEntityEstimate));
});
test('empty references yield zero amount/count and undefined comparison ratios',()=>{
 for(const comparison of ['equal-mass','equal-amount']){
 const s=m.moleCountingState({...d,comparison,massG:0,amountMol:0,seconds:180});
 assert.equal(s.referenceEntityRatio,null);assert.equal(s.observedEntityRatio,null);
 for(const a of s.samples){assert.equal(a.currentEntityEstimate,0);assert.equal(a.sourceMassG,0);assert.equal(a.observedGrossG,20);assert.equal(a.sourceZero,true);}
 }
});
test('mass/amount accounts, nonnegativity and correlated readout cells hold across transfer corners',()=>{
 for(const materialA of Object.keys(m.moleMaterials))for(const comparison of ['equal-mass','equal-amount'])for(const gridG of [.001,.01,.1])for(const amountMol of [0,.001,.5,1])for(const seconds of [0,30,30.5,30.75,70,110,110.75,124.9,125,180]){
 const s=m.moleCountingState({...d,materialA,comparison,gridG,amountMol,seconds});
 for(const a of s.samples){
 near(a.stockG+a.inFlightG+a.receivedG,a.sourceMassG);assert.equal(a.massResidualG,0);assert.equal(a.amountResidualMol,0);assert.equal(a.countFromMassResidual,0);
 for(const v of [a.stockG,a.inFlightG,a.receivedG,a.currentAmountMol,a.currentEntityEstimate])assert.ok(Number.isFinite(v)&&v>=0);
 assert.ok(a.massLowG<=a.receivedG+1e-12&&a.massHighG>=a.receivedG-1e-12);
 near(a.currentEntityEstimate,a.receivedG/a.molarMassGmol*6.02214076e23,1e8);
 }
 }
});
test('sample state serializes without lossy BigInt-to-number conversion of the exact definition',()=>{
 const s=JSON.parse(JSON.stringify(m.moleCountingState({...d,comparison:'equal-amount',amountMol:1,seconds:180})));
 assert.equal(s.avogadroExact,'602214076000000000000000');assert.equal(s.samples[0].sourceEntityExact.numerator,s.avogadroExact);
});
test('invalid, coerced and unsupported sub-reference inputs are rejected',()=>{
 for(const patch of [{materialA:'__proto__'},{materialB:'molecule'},{comparison:'same-volume'},{gridG:.02},{seconds:NaN},{massG:'10'},{massG:-1},{amountMol:2},{massG:1e-8},{amountMol:1e-9}])assert.throws(()=>m.validateMoleCounting({...d,...patch}));
 for(const raw of [null,[],3])assert.throws(()=>m.validateMoleCounting(raw));
});
test('full guide and selected sequence end with eligible paired readings and preserve selected materials',()=>{
 for(const time of [0,30,60,90,125,150,180]){const g=m.moleCountingGuide(time);assert.ok(g.caption);assert.equal(g.inputs.seconds,time);}
 const s=m.moleCountingSequence(120,{...d,materialA:'salt',materialB:'carbon',comparison:'equal-amount'});assert.equal(s.inputs.seconds,180);assert.equal(s.inputs.materialA,'salt');assert.equal(s.inputs.materialB,'carbon');assert.equal(m.moleCountingState(s.inputs).eligible,true);
 for(const t of [-1,181,NaN])assert.throws(()=>m.moleCountingGuide(t));for(const t of [-1,121,NaN])assert.throws(()=>m.moleCountingSequence(t,d));
});
test('the guide contains eighty seconds of actual quantity-changing sample transfer',()=>{
 assert.equal(m.moleCountingConstants.releaseEndS-m.moleCountingConstants.releaseStartS,80);
 for(const [seconds,fraction]of[[30,0],[50,.25],[70,.5],[90,.75],[110,1]]){
 const s=m.moleCountingState({...d,seconds});assert.equal(s.releasedFraction,fraction);
 }
 const s=m.moleCountingState({...d,seconds:110});assert.ok(s.samples.every(a=>a.inFlightG>0));
 assert.ok(m.moleCountingState({...d,seconds:110.75}).samples.every(a=>a.inFlightG===0));
});
