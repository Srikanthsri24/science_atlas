import test from'node:test';import assert from'node:assert/strict';import{loadTs}from'./load-ts.mjs';
const G=await loadTs('src/lib/chemistry/oxygenBudgetGeometry.ts'),M=await loadTs('src/lib/chemistry/oxygenBudget.ts');
test('allocation board click map round-trips both arrangements without accepting outside space',()=>{
 for(const portrait of [false,true])for(const co2Fraction of [0,.25,.5,1])for(const coFraction of [0,.25,.5,1])if(co2Fraction+coFraction<=1){
  const g=G.oxygenBudgetGeometry({...M.defaultOxygenBudget,co2Fraction,coFraction},portrait),point=G.oxygenMixtureAt(g.cursor,portrait);assert.ok(Math.abs(point[0]-co2Fraction)<1e-12&&Math.abs(point[1]-coFraction)<1e-12);
 }
 assert.equal(G.oxygenMixtureAt([100,100,0]),null);assert.equal(G.oxygenMixtureAt([NaN,0,0]),null);
 const edge=G.oxygenBudgetGeometry({...M.defaultOxygenBudget,co2Fraction:.7,coFraction:.3});const fractions=G.oxygenMixtureAt(edge.cursor);assert.deepEqual(fractions,[.7,.3]);assert.doesNotThrow(()=>M.oxygenBudgetState({...M.defaultOxygenBudget,co2Fraction:fractions[0],coFraction:fractions[1]}));
});
test('reservoir gauges and consistent product amount bars fit both viewing envelopes',()=>{
 for(const portrait of [false,true])for(const conversion of [0,.5,1]){
  const g=G.oxygenBudgetGeometry({...M.defaultOxygenBudget,fuelMmol:2,oxygenMmol:5,conversion},portrait,90);
  for(const r of g.reservoirs)assert.ok(r.gaugeHeight>=0&&r.gaugeHeight<=5);
  for(const p of g.products){assert.equal(p.maxMmol,4);assert.ok(p.height>=0&&p.height<=3);}
  for(const p of [g.cursor,g.node,...g.corners.map(c=>c.position),...g.products.map(p=>p.base),...g.reservoirs.map(r=>r.base)])p.forEach((v,i)=>assert.ok(v>=g.bounds.min[i]&&v<=g.bounds.max[i]));
  assert.equal(g.flowActive,conversion>0&&conversion<1);
 }
});
test('three-minute guide visibly changes budgets, allocations and finite reacted extent',()=>{
 assert.equal(G.oxygenBudgetGuideDuration,180);
 for(const t of [0,7,15,30,45,60,70,85,100,110,120,135,150,165,170,180])assert.doesNotThrow(()=>M.oxygenBudgetState(G.oxygenBudgetGuide(t).inputs));
 const poor=M.oxygenBudgetState(G.oxygenBudgetGuide(50).inputs),co=M.oxygenBudgetState(G.oxygenBudgetGuide(105).inputs),mixed=M.oxygenBudgetState(G.oxygenBudgetGuide(155).inputs),rich=M.oxygenBudgetState(G.oxygenBudgetGuide(180).inputs);
 assert.equal(poor.fuelRemainingMmol,.75);assert.equal(co.coMmol,1);assert.equal(mixed.co2Mmol,.5);assert.equal(mixed.carbonMmol,.5);assert.equal(rich.oxygenRemainingMmol,.5);
 for(const t of [-1,181,NaN])assert.throws(()=>G.oxygenBudgetGuide(t));
});
