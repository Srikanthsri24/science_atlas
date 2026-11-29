import test from'node:test';import assert from'node:assert/strict';import{loadTs}from'./load-ts.mjs';
const M=await loadTs('src/lib/chemistry/polymerChain.ts'),q=M.defaultPolymerChain;
const near=(a,b,rtol=2e-12)=>assert.ok(Math.abs(a-b)<=Math.max(Math.abs(b)*rtol,1e-25),`${a} vs ${b}`);
test('statistical-chain SI conversions, Einstein diffusion and finite mode times are consistent',()=>{
 const s=M.polymerChainState(q);near(s.segmentM,1e-9);near(s.thermalJ,1.380649e-23*298);near(s.springNPerM,3*s.thermalJ/1e-18);near(s.diffusionM2S,s.thermalJ/(20e-11));near(s.diffusionNm2Ns,s.diffusionM2S*1e9);near(s.amplitudeTauNs,s.amplitudeTauS*1e9);near(s.stressTauNs,s.amplitudeTauNs/2);
});
test('all finite Laplacian modes reconstruct open-chain bead forces and are orthonormal',()=>{
 for(const n of [2,3,10,20,60])for(let p=0;p<n;p++){
  const v=Array.from({length:n},(_,j)=>M.polymerModeBasis(n,p,j)),lambda=4*Math.sin(p*Math.PI/(2*n))**2;
  for(let j=0;j<n;j++){const force=(j? v[j]-v[j-1]:0)+(j<n-1?v[j]-v[j+1]:0);assert.ok(Math.abs(force-lambda*v[j])<1e-12);}
  near(v.reduce((a,x)=>a+x*x,0),1);
  for(let other=0;other<p;other++)assert.ok(Math.abs(v.reduce((a,x,j)=>a+x*M.polymerModeBasis(n,other,j),0))<1e-12);
 }
});
test('pair-distance sums and equipartition modes independently recover finite coil sizes',()=>{
 for(let n=2;n<=60;n++){
  const s=M.polymerChainState({...q,beadCount:n,perturbationNm:0});let pairs=0;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)pairs+=(j-i)*q.segmentNm**2;
  near(s.equilibriumRg2Nm2,pairs/n**2);near(3*s.modes.reduce((a,m)=>a+m.variancePerAxisNm2,0)/n,s.equilibriumRg2Nm2);
  const re=s.modes.reduce((a,m)=>a+3*m.variancePerAxisNm2*(M.polymerModeBasis(n,m.p,n-1)-M.polymerModeBasis(n,m.p,0))**2,0);near(re,s.equilibriumRe2Nm2);
 }
});
test('length changes diffusion, coil dimensions and relaxation without universal strength claims',()=>{
 const a=M.polymerChainState({...q,beadCount:10}),b=M.polymerChainState({...q,beadCount:40});near(a.diffusionM2S/b.diffusionM2S,4);assert.ok(b.equilibriumRg2Nm2>a.equilibriumRg2Nm2);assert.ok(b.amplitudeTauNs>a.amplitudeTauNs);
 const hot=M.polymerChainState({...q,temperatureK:333});const standard=M.polymerChainState(q);assert.ok(hot.diffusionM2S>standard.diffusionM2S);assert.ok(hot.amplitudeTauNs<standard.amplitudeTauNs);near(hot.equilibriumRg2Nm2,standard.equilibriumRg2Nm2);
});
test('mean perturbation relaxes while ensemble diffusion grows with the correct projection factor',()=>{
 const start=M.polymerChainState(q),later=M.polymerChainState({...q,elapsedNs:start.amplitudeTauNs});near(later.modeMeanNm,q.perturbationNm/Math.E);near((later.meanRg2Nm2-later.equilibriumRg2Nm2)/(start.meanRg2Nm2-start.equilibriumRg2Nm2),Math.exp(-2));near(later.centreMsd3DNm2/later.centreMsd2DNm2,1.5);assert.equal(start.centreMsd3DNm2,0);
});
test('exact OU transitions preserve equilibrium variance and compose independently of step size',()=>{
 for(const p of [1,5,19]){
  const a=M.polymerModeTransition(q,p,3,1),b=M.polymerModeTransition(q,p,a.meanNm,2),full=M.polymerModeTransition(q,p,3,3),s=M.polymerChainState(q).modes[p-1];
  near(full.meanNm,b.meanNm);near(full.varianceNm2,a.varianceNm2*b.decay**2+b.varianceNm2);near(s.variancePerAxisNm2,s.variancePerAxisNm2*full.decay**2+full.varianceNm2);
  const zero=M.polymerModeTransition(q,p,3,0);assert.equal(zero.meanNm,3);assert.equal(zero.varianceNm2,0);
 }
});
test('invalid preparations and translation-as-confined-mode operations are rejected',()=>{
 for(const extra of [{beadCount:1},{beadCount:2.5},{segmentNm:NaN},{temperatureK:0},{frictionKgS:0},{elapsedNs:100001},{perturbationNm:-1},{seed:0},{seed:1.5}])assert.throws(()=>M.polymerChainState({...q,...extra}));assert.throws(()=>M.polymerModeTransition(q,0,0,1));assert.throws(()=>M.polymerModeBasis(20,20,0));
});
