import test from'node:test';import assert from'node:assert/strict';import{loadTs}from'./load-ts.mjs';
const m=await loadTs('src/lib/chemistry/molarBasis.ts'),d=m.defaultMolarBasis;
const near=(a,b,tol=1e-12)=>assert.ok(Math.abs(a-b)<=Math.max(tol,Math.abs(b)*2e-12),`${a} != ${b}`);
test('formula contributions independently give the declared molar references, including parentheses and hydrate totals',()=>{
 const expected={salt:58.43976928,bicarbonate:84.00576928,carbonate:100.086,hydroxide:74.092,sucrose:342.297,water:18.015,sulfate:159.602,pentahydrate:249.677};
 for(const[id,M]of Object.entries(expected)){const f=m.formulaMolarBasis(id);near(f.molarMassGmol,M);near(f.entries.reduce((n,e)=>n+e.contributionGmol,0),M);}
 assert.deepEqual(m.molarReferenceForms.hydroxide.counts,{Ca:1,O:2,H:2});assert.deepEqual(m.molarReferenceForms.pentahydrate.counts,{Cu:1,S:1,O:9,H:10});
 near(m.formulaMolarBasis('pentahydrate').molarMassGmol-m.formulaMolarBasis('sulfate').molarMassGmol,5*18.015);
});
test('known target fraction partitions mass; the balance does not determine purity',()=>{
 const a=m.molarBasisState({...d,massG:25,purity:1,seconds:200}),b=m.molarBasisState({...d,massG:25,purity:.4,seconds:200});
 assert.equal(a.observedGrossG,b.observedGrossG);assert.equal(b.targetComponentG,10);assert.equal(b.unspecifiedImpurityG,15);near(b.referenceAmountMol,10/84.00576928);
});
test('changing analysis assumptions never transforms the physical specimen or the correct amount',()=>{
 const good=m.molarBasisState({...d,specimen:'pentahydrate',assumedForm:'pentahydrate',massG:25,purity:.8,seconds:200});
 const bad=m.molarBasisState({...good.inputs,assumedForm:'sulfate',applyPurity:false});
 for(const key of ['stockG','inFlightG','receivedG','targetComponentG','unspecifiedImpurityG','referenceAmountMol','observedGrossG','observedCorrectAmountMol'])assert.equal(bad[key],good[key]);
 near(bad.observedAssumedAmountMol/good.observedCorrectAmountMol,249.677/(159.602*.8));assert.equal(bad.formulaAssumptionMatches,false);assert.equal(bad.purityAssumptionMatches,false);
});
test('hydrate core and crystal-water ledgers close without inventing a heating experiment',()=>{
 const s=m.molarBasisState({...d,specimen:'pentahydrate',assumedForm:'pentahydrate',massG:24.9677,seconds:200});
 near(s.referenceAmountMol,.1);near(s.crystalWaterInventoryG,9.0075);near(s.formulaCoreInventoryG,15.9602);assert.equal(s.hydratePartitionResidualG,0);
 const water=m.molarBasisState({...d,specimen:'water',seconds:200});assert.equal(water.crystalWaterInventoryG,0);near(water.formulaCoreInventoryG,water.targetComponentG);
});
test('zero target fraction and empty or unresolved readouts keep relative comparisons undefined',()=>{
 for(const q of [{purity:0,applyPurity:false,massG:10},{massG:0},{massG:.001,gridG:.1}]){const s=m.molarBasisState({...d,...q,seconds:200});assert.equal(s.observedCorrectAmountMol,0);assert.equal(s.observedBasisRelativeBias,null);}
 const p=m.molarBasisState({...d,purity:0,applyPurity:false,massG:10,seconds:200});assert.ok(p.observedAssumedAmountMol>0);assert.ok(p.observedBasisBiasMol>0);
});
test('target masses distinguish impossible, out-of-range, unresolved and zero-target cases',()=>{
 const impossible=m.molarBasisState({...d,purity:0,targetMol:.1});assert.equal(impossible.requiredSpecimenG,null);assert.equal(impossible.requiredWithinRange,false);assert.equal(impossible.requiredResolvable,false);
 const empty=m.molarBasisState({...d,purity:0,targetMol:0});assert.equal(empty.requiredSpecimenG,0);assert.equal(empty.requiredWithinRange,true);assert.equal(empty.requiredResolvable,true);
 const huge=m.molarBasisState({...d,specimen:'sucrose',purity:.001,targetMol:1});near(huge.requiredSpecimenG,342297);assert.equal(huge.requiredWithinRange,false);
 const tiny=m.molarBasisState({...d,specimen:'water',targetMol:.000001,gridG:.1});assert.equal(tiny.requiredWithinRange,true);assert.equal(tiny.requiredResolvable,false);
});
test('the nearest readout-grid target is a preparation prediction, not an exact observed target amount',()=>{
 const s=m.molarBasisState({...d,targetMol:.1,gridG:.001});near(s.requiredSpecimenG,8.400576928);assert.equal(s.requiredRoundedNetPredictionG,8.401);near(s.requiredRoundedAmountPredictionMol,8.401/84.00576928);assert.notEqual(s.requiredAmountResidualPredictionMol,0);
});
test('exact decimal half-up ties and delayed final weighing prevent false measured values',()=>{
 const s=m.molarBasisState({...d,massG:.5005,seconds:200});assert.equal(s.readIndex,13001);assert.equal(s.observedGrossG,13.001);assert.equal(s.observedNetG,.501);
 for(const seconds of [0,14.9,15,30,30.4,120.8,134.99]){const s=m.molarBasisState({...d,seconds});assert.equal(s.observedNetG,null);assert.equal(s.observedCorrectAmountMol,null);assert.equal(s.balanceDisplayG,seconds<15?12.5:null);}
 assert.equal(m.molarBasisState({...d,seconds:135}).eligible,true);
});
test('ninety-second delivery conserves stock, flight, received and target-component partitions',()=>{
 assert.equal(m.molarBasisConstants.releaseEndS-m.molarBasisConstants.releaseStartS,90);
 const early=m.molarBasisState({...d,seconds:30.4});assert.ok(early.inFlightG>0);assert.equal(early.receivedG,0);
 assert.ok(m.molarBasisState({...d,seconds:120}).inFlightG>0);assert.equal(m.molarBasisState({...d,seconds:120.8}).inFlightG,0);
 for(const specimen of Object.keys(m.molarReferenceForms))for(const assumedForm of ['water','pentahydrate'])for(const purity of [0,.3,1])for(const applyPurity of [false,true])for(const gridG of [.001,.01,.1])for(const seconds of [0,30.4,75,120.8,135,200]){
 const s=m.molarBasisState({...d,specimen,assumedForm,purity,applyPurity,gridG,seconds});
 for(const key of ['materialResidualG','purityPartitionResidualG','formulaMassPartitionResidualG','hydratePartitionResidualG'])assert.equal(s[key],0,key);
 near(s.stockG+s.inFlightG+s.receivedG,d.massG);near(s.targetComponentG+s.unspecifiedImpurityG,s.receivedG);
 for(const v of [s.stockG,s.inFlightG,s.receivedG,s.targetComponentG,s.unspecifiedImpurityG,s.referenceAmountMol])assert.ok(Number.isFinite(v)&&v>=0);
 if(s.eligible)assert.ok(s.observedCorrectLowMol<=s.referenceAmountMol+1e-12&&s.observedCorrectHighMol>=s.referenceAmountMol-1e-12);
 }
});
test('formula assembly is explicitly a display ledger and never changes the known molar mass',()=>{
 for(const specimen of Object.keys(m.molarReferenceForms)){
 const before=m.molarBasisState({...d,specimen,seconds:135}),during=m.molarBasisState({...d,specimen,seconds:150}),after=m.molarBasisState({...d,specimen,seconds:170});
 assert.equal(before.assembledDisplayMolarGmol,0);assert.ok(during.assembledDisplayMolarGmol>0);near(after.assembledDisplayMolarGmol,after.form.molarMassGmol);
 assert.equal(before.form.molarMassGmol,after.form.molarMassGmol);assert.equal(before.referenceAmountMol,after.referenceAmountMol);
 }
});
test('strict input validation rejects coerced, unknown, nonfinite and unsupported references',()=>{
 for(const patch of [{specimen:'__proto__'},{assumedForm:'CuSO4'},{massG:'8.4'},{massG:-1},{massG:51},{purity:1.1},{applyPurity:1},{seconds:NaN},{targetMol:Infinity},{gridG:.02},{purity:1e-8}])assert.throws(()=>m.validateMolarBasis({...d,...patch}));
 for(const x of [null,[],3])assert.throws(()=>m.validateMolarBasis(x));assert.throws(()=>m.formulaMolarBasis('constructor'));
});
test('guide and selected protocols preserve valid form assumptions and exceed a minute of meaningful motion',()=>{
 const start=m.molarBasisGuide(27),end=m.molarBasisGuide(108);assert.equal(start.inputs.seconds,30);assert.equal(end.inputs.seconds,120);assert.ok(108-27>=60);
 for(const seconds of [0,27,60,108,121.5,153,180]){const g=m.molarBasisGuide(seconds);assert.ok(g.caption);assert.doesNotThrow(()=>m.molarBasisState(g.inputs));}
 const q=m.molarBasisSequence(120,{...d,specimen:'pentahydrate',assumedForm:'sulfate',purity:.8});assert.equal(q.inputs.seconds,200);assert.equal(q.inputs.specimen,'pentahydrate');assert.equal(q.inputs.assumedForm,'sulfate');
 for(const t of [-1,181,NaN])assert.throws(()=>m.molarBasisGuide(t));for(const t of [-1,121,NaN])assert.throws(()=>m.molarBasisSequence(t,d));
});
