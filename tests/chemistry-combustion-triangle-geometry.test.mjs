import test from'node:test';import assert from'node:assert/strict';import{loadTs}from'./load-ts.mjs';
const M=await loadTs('src/lib/chemistry/combustionTriangle.ts'),G=await loadTs('src/lib/chemistry/combustionTriangleGeometry.ts');
test('stock gauges are exact fixed-scale amount references and empty reservoirs contain no visible gas signs',()=>{
 for(const portrait of[false,true])for(const fuelMmol of[0,.1,2])for(const oxygenMmol of[0,.2,4]){
  const g=G.combustionGeometry({...M.defaultCombustion,fuelMmol,oxygenMmol},portrait);
  assert.equal(g.reservoirs[0].gaugeHeight,6*fuelMmol/2);assert.equal(g.reservoirs[1].gaugeHeight,6*oxygenMmol/4);
  for(const r of g.reservoirs){assert.ok(r.fraction>=0&&r.fraction<=1);assert.ok(r.cloud.every(p=>p.visible===(r.remainingMol>0)));}
 }
});
test('actual reaction controls flame and feed signs while the cooling thermal node can remain warm',()=>{
 for(const portrait of[false,true]){
  const lit=G.combustionGeometry(M.combustionGuide(60).inputs,portrait),fuelOff=G.combustionGeometry(M.combustionGuide(80).inputs,portrait),quenched=G.combustionGeometry(M.combustionGuide(170).inputs,portrait);
  assert.ok(lit.flame.every(p=>p.visible)&&lit.feedMarkers.every(p=>p.visible));
  assert.ok(fuelOff.flame.every(p=>!p.visible)&&fuelOff.feedMarkers.every(p=>!p.visible));assert.ok(fuelOff.nodeGlow>0);
  assert.ok(quenched.flame.every(p=>!p.visible));assert.ok(quenched.nodeGlow>0&&quenched.nodeGlow<lit.nodeGlow);
  assert.equal(lit.ignitionActive,false);assert.equal(fuelOff.paths.find(p=>p.id==='fuel').angle,Math.PI/2);
 }
});
test('feed markers and flame geometry genuinely move through elapsed reference time',()=>{
 const a=G.combustionGeometry(M.combustionGuide(60).inputs),b=G.combustionGeometry(M.combustionGuide(60.2).inputs);
 assert.notDeepEqual(a.feedMarkers.map(p=>p.position),b.feedMarkers.map(p=>p.position));assert.notDeepEqual(a.flame,b.flame);
 assert.equal(a.state.burning,true);assert.equal(b.state.burning,true);
 assert.equal(a.state.referencePowerW,b.state.referencePowerW);
});
test('all reservoir stock corners, markers, complete plume and apparatus fit both framing envelopes',()=>{
 for(const portrait of[false,true])for(const t of[0,25,60,80,100,120,140,155,170]){
  const g=G.combustionGeometry(M.combustionGuide(t).inputs,portrait),points=[...g.paths.flatMap(p=>[...p.points,p.valve]),...g.feedMarkers.map(p=>p.position),...g.flame.map(p=>p.position),g.node,g.igniter,g.coolingPlate,...g.reservoirs.flatMap(r=>[...r.cloud.map(p=>p.position),[r.base[0]-r.radius,r.base[1],-r.radius],[r.base[0]+r.radius,r.base[1]+r.height+1,r.radius]])];
  for(const p of points)for(let i=0;i<3;i++)assert.ok(p[i]>=g.limits.min[i]&&p[i]<=g.limits.max[i]);
  assert.ok(g.energyFraction>=0&&g.energyFraction<1);assert.equal(g.thresholdFraction,4/30);
 }
});
