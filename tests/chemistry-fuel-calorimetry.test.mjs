import test from 'node:test';import assert from 'node:assert/strict';import{loadTs}from'./load-ts.mjs';
const M=await loadTs('src/lib/chemistry/fuelCalorimetry.ts');
const near=(a,b)=>assert.ok(Math.abs(a-b)<=3e-12*Math.max(Math.abs(b),1e-12),`${a} != ${b}`);
const state=(q={})=>M.fuelCalorimetryState({...M.defaultFuelCalorimetry,...q});
test('zero burning gives no energy and undefined experimental energy per gram',()=>{
 for(const q of [{seconds:0},{fuelG:0,seconds:200}]){const s=state(q);assert.equal(s.burnedG,0);assert.equal(s.storedJ,0);assert.equal(s.temperatureC,20);assert.equal(s.apparentWaterJg,null);assert.equal(s.reconstructedReferenceJg,null);}
});
test('adiabatic captured heat partitions between water and can with explicit escaped heat',()=>{
 const s=state({lossWK:0,seconds:50});near(s.burnedG,.1);near(s.storedJ,s.capturedJ);assert.equal(s.lossJ,0);near(s.waterJ+s.canJ,s.storedJ);near(s.reconstructedReferenceJg,s.referenceJg);assert.ok(s.apparentWaterJg<s.referenceJg);
});
test('finite fuel stops at exact exhaustion while the water subsequently cools',()=>{
 const a=state({seconds:100}),b=state({seconds:180});assert.equal(a.remainingFuelG,0);assert.equal(a.burning,false);assert.equal(b.burnedG,.2);near(a.chemicalJ,b.chemicalJ);assert.ok(b.temperatureC<a.temperatureC);assert.ok(b.lossJ>a.lossJ);near(b.reconstructedReferenceJg,b.referenceJg);
});
test('model accounts close and remain below boiling throughout preparation corners',()=>{
 for(const fuel of ['methanol','ethanol'])for(const fuelG of [0,.1,.4])for(const waterG of [50,250])for(const canJK of [20,80])for(const capture of [.1,.6])for(const lossWK of [0,1e-12,2])for(const seconds of [0,50,200,240]){
  const s=state({fuel,fuelG,waterG,canJK,capture,lossWK,seconds});near(s.burnedG+s.remainingFuelG,fuelG);near(s.escapedJ+s.lossJ+s.storedJ,s.chemicalJ);near(s.waterJ+s.canJ,s.storedJ);assert.ok(s.temperatureC>=20&&s.temperatureC<100);assert.ok(s.lossJ>=0&&s.storedJ>=0);
 }
});
test('fuel reference, water load and capture are separate variables',()=>{
 const a=state({fuel:'methanol',seconds:80}),b=state({fuel:'ethanol',seconds:80}),c=state({fuel:'ethanol',capture:.1,seconds:80}),d=state({waterG:250,seconds:80});assert.ok(b.referenceJg>a.referenceJg);assert.equal(c.referenceJg,b.referenceJg);assert.ok(c.temperatureC<b.temperatureC);assert.ok(d.temperatureC<b.temperatureC);
});
test('invalid inputs are rejected without hiding unsupported values',()=>{
 for(const q of [null,[],{}, {...M.defaultFuelCalorimetry,fuel:'toString'},{...M.defaultFuelCalorimetry,waterG:0},{...M.defaultFuelCalorimetry,seconds:241},{...M.defaultFuelCalorimetry,capture:NaN}])assert.throws(()=>M.fuelCalorimetryState(q));
});
