import test from'node:test';import assert from'node:assert/strict';import{loadTs}from'./load-ts.mjs';
const M=await loadTs('src/lib/chemistry/oxygenBudget.ts');
const state=(q={})=>M.oxygenBudgetState({...M.defaultOxygenBudget,...q});
const near=(a,b)=>assert.ok(Math.abs(a-b)<=3e-12*Math.max(Math.abs(b),1e-12),`${a} != ${b}`);
test('the same finite oxygen budget permits different explicitly selected balanced products',()=>{
 const a=state(),b=state({co2Fraction:.5,coFraction:0});
 assert.equal(a.oxygenUsedMmol,1.5);assert.equal(b.oxygenUsedMmol,1.5);assert.equal(a.fuelRemainingMmol,0);assert.equal(b.fuelRemainingMmol,0);
 assert.equal(a.coMmol,1);assert.equal(b.co2Mmol,.5);assert.equal(b.carbonMmol,.5);near(b.releaseJ-a.releaseJ,86.225);
 assert.equal(a.selectedFullConversionPossible,true);assert.equal(b.selectedFullConversionPossible,true);
});
test('feasible region distinguishes absent fuel, insufficient oxygen, a single point and unrestricted triangle',()=>{
 assert.equal(M.oxygenBudgetRegion(0,1).area,null);assert.equal(M.oxygenBudgetRegion(1,.5).vertices.length,0);
 assert.deepEqual(M.oxygenBudgetRegion(1,1).vertices,[[0,0]]);assert.equal(M.oxygenBudgetRegion(1,1).coverage,0);
 assert.deepEqual(M.oxygenBudgetRegion(1,1.5).vertices,[[0,0],[.5,0],[0,1]]);assert.equal(M.oxygenBudgetRegion(1,1.5).area,.25);
 assert.equal(M.oxygenBudgetRegion(1,2).coverage,1);assert.equal(M.oxygenBudgetRegion(1,5).vertices.length,3);
});
test('all allocation corners conserve every element with finite unreacted stocks',()=>{
 for(const fuelMmol of [0,.1,1,2])for(const oxygenMmol of [0,.5,1,1.5,2,5])for(const co2Fraction of [0,.25,.5,.75,1])for(const coFraction of [0,.25,.5,.75,1])if(co2Fraction+coFraction<=1)for(const conversion of [0,.1,1]){
  const s=state({fuelMmol,oxygenMmol,co2Fraction,coFraction,conversion});
  for(const e of ['C','H','O'])near(s.after[e],s.before[e]);
  assert.ok(s.fuelRemainingMmol>=0&&s.oxygenRemainingMmol>=0);assert.ok(s.extentMmol<=fuelMmol);
  for(const[x,y]of s.region.vertices){assert.ok(x>=0&&y>=0&&x+y<=1+1e-14);assert.ok(x+.5*y<=s.region.budget+1e-14);}
 }
});
test('incomplete conversion is explicit when the chosen allocation needs more oxygen',()=>{
 const s=state({oxygenMmol:.5,co2Fraction:1,coFraction:0});assert.equal(s.selectedFullConversionPossible,false);assert.equal(s.extentMmol,.25);assert.equal(s.fuelRemainingMmol,.75);assert.equal(s.oxygenRemainingMmol,0);assert.equal(s.waterGasMmol,.5);
});
test('invalid fractions, units/ranges and unsupported tiny preparation amounts are rejected',()=>{
 for(const q of [null,[],{}, {...M.defaultOxygenBudget,co2Fraction:.5},{...M.defaultOxygenBudget,fuelMmol:1e-15},{...M.defaultOxygenBudget,conversion:NaN},{...M.defaultOxygenBudget,oxygenMmol:6}])assert.throws(()=>M.oxygenBudgetState(q));
});
test('near-exhaustion genuine fuel and oxygen surpluses retain their small positive amounts',()=>{
 const a=state({oxygenMmol:1.5-1e-12}),b=state({oxygenMmol:1.5+1e-12});
 // Exact rational oracle for the canonical decimal preparation values, not a rounded
 // subtraction of the already computed reaction extent.
 near(a.fuelRemainingMmol,6.666666666666667e-13);assert.equal(a.oxygenRemainingMmol,0);
 near(b.oxygenRemainingMmol,1e-12);assert.equal(b.fuelRemainingMmol,0);
 assert.ok(a.fuelRemainingMmol>0&&b.oxygenRemainingMmol>0);
});

test('decimal simplex boundaries and exact oxygen thresholds do not change with binary rounding',()=>{
 const a=state({co2Fraction:.1,coFraction:.9,oxygenMmol:1.55});assert.equal(a.carbonFraction,0);assert.equal(a.selectedFullConversionPossible,true);assert.equal(a.fuelRemainingMmol,0);assert.equal(a.oxygenRemainingMmol,0);
 const b=state({co2Fraction:.1,coFraction:.1,oxygenMmol:1.15});assert.equal(b.selectedFullConversionPossible,true);assert.equal(b.oxygenRemainingMmol,0);
 assert.throws(()=>state({co2Fraction:.7,coFraction:.30000000000000004}));
});
