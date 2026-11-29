import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTs } from './load-ts.mjs';
const M=await loadTs('src/lib/chemistry/combustionTriangle.ts');
const control=(seconds,extra={})=>({...M.defaultCombustionControl,seconds,...extra});
const state=(history,extra={})=>M.combustionState({...M.defaultCombustion,...extra,history});
const near=(a,b,tol=1e-11)=>assert.ok(Math.abs(a-b)<=tol*Math.max(1,Math.abs(b)),`${a} != ${b}`);
test('selected gas-water formation enthalpies yield the declared reaction reference',()=>{
 const k=M.combustionReference;
 near(-(k.carbonDioxideFormationKJmol+2*k.waterVapourFormationKJmol-k.methaneFormationKJmol)*1000,k.releaseJmol);
 assert.ok(k.releaseJmol<850000,'must not substitute the liquid-water heat');
});
test('cold fuel and oxygen alone do not burn; ignition heats the node before enabling reaction',()=>{
 const cold=state([control(120)]);assert.equal(cold.burnedMol,0);assert.equal(cold.bodyJ,0);assert.equal(cold.burning,false);
 const hot=state([control(20,{ignitionW:1})]);assert.ok(hot.burnedMol>0);assert.ok(hot.intervals.some(i=>i.event==='thermal ignition'));
 const first=hot.intervals[0];assert.equal(first.burning,false);assert.equal(first.reactionMol,0);near(first.finalBodyJ,hot.thresholdJ);
});
test('removing the igniter can sustain combustion through retained reaction heat',()=>{
 const prepared=state([control(20,{ignitionW:1})]);
 const after=state([control(20,{ignitionW:1}),control(30)]);
 assert.ok(after.burnedMol>prepared.burnedMol);assert.equal(after.burning,true);near(after.ignitionJ,20);assert.ok(after.bodyJ>after.thresholdJ);
 near(after.burnedMol-prepared.burnedMol,30*M.combustionReference.reactionMolS);
});
test('each missing ingredient blocks reaction while existing energy cools without vanishing',()=>{
 for(const missing of [{fuelGate:false},{oxygenGate:false}]){
  const pre=state([control(20,{ignitionW:1})]);const s=state([control(20,{ignitionW:1}),control(20,missing)]);
  near(s.burnedMol,pre.burnedMol);assert.equal(s.burning,false);near(s.bodyJ,pre.bodyJ*Math.exp(-2));assert.ok(s.lossJ>pre.lossJ);
 }
 for(const extra of [{fuelMmol:0},{oxygenMmol:0}]){const s=state([control(20,{ignitionW:1})],extra);assert.equal(s.burnedMol,0);assert.ok(s.bodyJ>0);assert.equal(s.burning,false);}
});
test('increased heat loss crosses the thermal threshold and extinguishes without consuming future fuel',()=>{
 const s=state([control(20,{ignitionW:1}),control(20,{coolingWk:.02})]);
 const i=s.intervals.find(i=>i.event==='thermal extinction');assert.ok(i);near(i.finalBodyJ,s.thresholdJ);assert.equal(s.burning,false);assert.ok(s.bodyJ>0&&s.bodyJ<s.thresholdJ);
 assert.ok(s.intervals.at(-1).reactionMol===0);assert.ok(s.fuelRemainingMol>0&&s.oxygenRemainingMol>0);
});
test('finite fuel or oxygen exhaustion preserves leftovers and all element and energy accounts',()=>{
 for(const fuelMmol of [0,.01,.1,2])for(const oxygenMmol of [0,.02,.2,4])for(const initialRiseK of [0,200,400])for(const coolingWk of [0,.02]){
  const s=state([control(120,{ignitionW:1,coolingWk})],{fuelMmol,oxygenMmol,initialRiseK});
  assert.ok(s.fuelRemainingMol>=0&&s.oxygenRemainingMol>=0&&s.bodyJ>=0);
  near(s.initialFuelMol,s.fuelRemainingMol+s.burnedMol);near(s.initialOxygenMol,s.oxygenRemainingMol+2*s.burnedMol);
  near(s.carbonInitialMol,s.carbonFinalMol);near(s.hydrogenInitialMol,s.hydrogenFinalMol);near(s.oxygenInitialMol,s.oxygenFinalMol);
  near(s.energyInputJ,s.energyAccountedJ);near(s.chemicalJ,s.retainedJ+s.exportedJ);assert.ok(s.lossJ>=0);
 }
});
test('history partitioning does not change analytical stock or thermal evolution',()=>{
 const a=state([control(100,{ignitionW:1})]),b=state([control(13,{ignitionW:1}),control(17,{ignitionW:1}),control(70,{ignitionW:1})]);
 for(const key of ['bodyJ','burnedMol','fuelRemainingMol','oxygenRemainingMol','lossJ','ignitionJ','chemicalJ'])near(a[key],b[key]);
 const saved=JSON.stringify(b.inputs);M.combustionState(b.inputs);assert.equal(JSON.stringify(b.inputs),saved);
});
test('tiny positive thermal losses and long cooling tails are not erased by cancellation',()=>{
 const tiny=state([control(1e-9,{ignitionW:1})]);assert.ok(tiny.bodyJ>0&&tiny.lossJ>0);near(tiny.bodyJ+tiny.lossJ,1e-9);
 const tail=state([control(120,{fuelGate:false,coolingWk:.02})],{initialRiseK:1});assert.ok(tail.bodyJ>0);assert.equal(tail.burnedMol,0);
 assert.ok(M.combustionLossKernel(1e-10)>0);assert.throws(()=>M.combustionLossKernel(-1));
});
test('guide retains chronological conditions and distinguishes ingredient removal from heat feedback',()=>{
 const sustained=M.combustionState(M.combustionGuide(69).inputs);assert.equal(sustained.burning,true);near(sustained.ignitionJ,20);
 assert.equal(M.combustionState(M.combustionGuide(89).inputs).burning,false);
 assert.equal(M.combustionState(M.combustionGuide(129).inputs).burning,false);
 assert.equal(M.combustionState(M.combustionGuide(170).inputs).burning,false);
 assert.equal(M.combustionGuide(169.9).recordable,false);assert.equal(M.combustionGuide(170).recordable,true);
 for(let t=0;t<=180;t+=.5){const g=M.combustionGuide(t),s=M.combustionState(g.inputs);near(s.elapsedS,Math.max(0,Math.min(150,t-20)));near(s.energyInputJ,s.energyAccountedJ);}
});
test('invalid stocks, powers, gates, durations and retroactive overlong histories are rejected',()=>{
 for(const patch of [{fuelMmol:-1},{oxygenMmol:5},{initialRiseK:401},{history:Array(33).fill(control(1))},{history:Array(6).fill(control(120))},{history:[control(1,{fuelGate:1})]},{history:[control(1,{ignitionW:3})]},{history:[control(1,{coolingWk:-1})]},{history:[control(NaN)]}])assert.throws(()=>M.combustionState({...M.defaultCombustion,...patch}));
 for(const t of [-1,180.1,NaN,Infinity])assert.throws(()=>M.combustionGuide(t));
});
test('committing controls preserves past exposure and merges only compatible chronological intervals',()=>{
 const first={...M.defaultCombustion,history:[control(10,{ignitionW:1})]},saved=JSON.stringify(first);
 const equal=M.appendCombustionControl(first,control(5,{ignitionW:1}));assert.equal(equal.history.length,1);assert.equal(equal.history[0].seconds,15);
 const changed=M.appendCombustionControl(equal,control(0,{fuelGate:false}));assert.equal(changed.history.length,2);assert.equal(changed.history[0].seconds,15);
 const pending=M.appendCombustionControl(changed,control(0,{oxygenGate:false}));assert.equal(pending.history.length,2);assert.equal(pending.history[1].oxygenGate,false);
 assert.equal(JSON.stringify(first),saved);assert.throws(()=>M.appendCombustionControl(first,control(121)));
});
test('manual continuation crosses120second boundaries but respects32control and600second limits',()=>{
 let q={...M.defaultCombustion,history:[control(120)]};assert.equal(M.combustionManualWindow(q,control(0)).seconds,120);
 q=M.appendCombustionControl(q,control(5));assert.equal(M.combustionState(q).elapsedS,125);assert.equal(q.history.length,2);
 const fullRows={...M.defaultCombustion,history:[...Array.from({length:31},()=>control(1)),control(120)]};assert.equal(M.combustionManualWindow(fullRows,control(0)).seconds,0);
 const partial={...fullRows,history:[...fullRows.history.slice(0,-1),control(117)]};assert.equal(M.combustionManualWindow(partial,control(0)).seconds,3);assert.equal(M.combustionManualWindow(partial,control(0,{fuelGate:false})).seconds,0);
 const complete={...M.defaultCombustion,history:Array.from({length:5},()=>control(120))};assert.equal(M.combustionManualWindow(complete,control(0)).seconds,0);
 const nearly={...M.defaultCombustion,history:[...Array.from({length:4},()=>control(120)),control(119)]};assert.equal(M.combustionManualWindow(nearly,control(0)).seconds,1);
});
