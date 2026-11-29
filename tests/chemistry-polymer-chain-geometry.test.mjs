import test from'node:test';import assert from'node:assert/strict';import{loadTs}from'./load-ts.mjs';
const C=await loadTs('src/lib/chemistry/polymerChain.ts'),G=await loadTs('src/lib/chemistry/polymerChainGeometry.ts');
const near=(a,b,t=1e-10)=>assert.ok(Math.abs(a-b)<=t,`${a} vs ${b}`);
test('shared physical-scale bounds contain all stored and interpolated bead markers',()=>{
 for(const beadCount of [2,20,60]){const pair=G.createPolymerComparison({...C.defaultPolymerChain,beadCount,perturbationNm:20},10,1000,30);for(const portrait of [false,true])for(let i=0;i<=60;i++){
  const g=G.polymerComparisonGeometry(pair,i/60*1000,portrait,true);for(const panel of g.panels)for(const p of panel.points)for(let a=0;a<3;a++)assert.ok(p[a]-g.beadRadiusNm>=g.bounds.min[a]-1e-10&&p[a]+g.beadRadiusNm<=g.bounds.max[a]+1e-10);
  for(const panel of g.panels){const mean=panel.points.reduce((v,p)=>v.map((x,a)=>x+p[a]/panel.points.length),[0,0,0]);mean.forEach((v,a)=>near(v,panel.offset[a]));}
 }}
});
test('matched bead counts and seeds reproduce the same physical chain without a visual rescale',()=>{
 const pair=G.createPolymerComparison({...C.defaultPolymerChain,beadCount:10},10,100,20),g=G.polymerComparisonGeometry(pair,33,false,true),[a,b]=g.panels;assert.deepEqual(a.sample.relativeNm,b.sample.relativeNm);near(a.state.diffusionNm2Ns,b.state.diffusionNm2Ns);assert.equal(a.sample.interpolated,true);assert.equal(a.stored.interpolated,false);assert.equal(a.stored.timeNs,30);assert.equal(a.centreTrail.length,7);
});
test('guide spans180seconds with a common physical clock for both comparison panels',()=>{
 const first=G.polymerChainGuide(0),end=G.polymerChainGuide(180);assert.equal(first.inputs.elapsedNs,0);assert.equal(first.referenceCount,10);assert.equal(first.inputs.beadCount,40);near(end.inputs.elapsedNs,end.horizonNs);assert.equal(G.polymerChainGuide(15).inputs.elapsedNs,0);assert.ok(G.polymerChainGuide(100).inputs.elapsedNs>0);for(const t of [-1,181,NaN])assert.throws(()=>G.polymerChainGuide(t));
});
test('expected RMS indicators and all projected centre paths fit the cached shared scales',()=>{
 const pair=G.createPolymerComparison({...C.defaultPolymerChain,beadCount:60,perturbationNm:0},10,100000,30);
 for(const t of [0,1,50000,100000]){const g=G.polymerComparisonGeometry(pair,t,false,true);for(const p of g.panels){assert.ok(Math.sqrt(p.state.meanRg2Nm2)<=pair.radiusNm);assert.ok(Math.sqrt(p.state.centreMsd2DNm2)<=pair.centreProjectionRadiusNm+1e-10);for(const f of p.centreTrail)assert.ok(Math.hypot(f.position[0],f.position[1])<=pair.centreProjectionRadiusNm+1e-10);}}
});
