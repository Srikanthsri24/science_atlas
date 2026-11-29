import test from'node:test';import assert from'node:assert/strict';import{loadTs}from'./load-ts.mjs';
const C=await loadTs('src/lib/chemistry/polymerChain.ts'),M=await loadTs('src/lib/chemistry/polymerChainMotion.ts'),q=C.defaultPolymerChain;
const near=(a,b,t=1e-10)=>assert.ok(Math.abs(a-b)<=t,`${a} vs ${b}`);
test('seeded exact-mode trajectories reproduce snapshots without mutating their preparation',()=>{
 const original={...q},a=M.createPolymerTrajectory(q,100,20),b=M.createPolymerTrajectory(q,100,20);assert.deepEqual(a.frames,b.frames);assert.deepEqual(q,original);assert.equal(a.frames.length,21);assert.equal(a.frames[0].timeNs,0);assert.equal(a.frames.at(-1).timeNs,100);assert.notDeepEqual(a.frames,M.createPolymerTrajectory({...q,seed:135},100,20).frames);
});
test('normal-mode coordinates have zero relative centroid and reconstruct sample observations',()=>{
 for(const n of [2,20,60]){
  const t=M.createPolymerTrajectory({...q,beadCount:n},1000,20);
  for(const f of t.frames){const mean=[0,0,0];let re=0,rg=0;for(let j=0;j<n;j++)for(let a=0;a<3;a++)mean[a]+=f.relativeNm[3*j+a]/n;mean.forEach(v=>near(v,0));for(let j=0;j<n;j++)for(let a=0;a<3;a++)rg+=(f.relativeNm[j*3+a]-mean[a])**2/n;for(let a=0;a<3;a++)re+=(f.relativeNm[(n-1)*3+a]-f.relativeNm[a])**2;near(re,f.sampleRe2Nm2);near(rg,f.sampleRg2Nm2);assert.ok(f.relativeNm.every(Number.isFinite));}
 }
});
test('stored observations and drawing interpolation carry distinct time provenance',()=>{
 const t=M.createPolymerTrajectory(q,100,10),stored=M.samplePolymerTrajectory(t,15),draw=M.samplePolymerTrajectory(t,15,true);assert.equal(stored.timeNs,10);assert.equal(stored.requestedTimeNs,15);assert.equal(stored.interpolated,false);assert.equal(draw.timeNs,15);assert.equal(draw.interpolated,true);for(let i=0;i<draw.relativeNm.length;i++)near(draw.relativeNm[i],(t.frames[1].relativeNm[i]+t.frames[2].relativeNm[i])/2);assert.equal(M.samplePolymerTrajectory(t,100).sampleIndex,10);stored.relativeNm[0]=999;assert.notEqual(t.frames[1].relativeNm[0],999);
});
test('seed ensembles agree with independent thermal, perturbation and Brownian expectations',()=>{
 const prep={...q,beadCount:3,perturbationNm:2},base=C.polymerChainState(prep),elapsedNs=base.amplitudeTauNs,s=C.polymerChainState({...prep,elapsedNs});let rg=0,re=0,cm=0,mode=0;
 const n=4000;for(let seed=1;seed<=n;seed++){const f=M.createPolymerTrajectory({...prep,seed},elapsedNs,1).frames[1];rg+=f.sampleRg2Nm2/n;re+=f.sampleRe2Nm2/n;cm+=f.sampleCentreDisplacement2Nm2/n;mode+=f.modesNm[0]/n;}
 assert.ok(Math.abs(rg/s.meanRg2Nm2-1)<.06,`Rg ${rg} / ${s.meanRg2Nm2}`);assert.ok(Math.abs(re/s.meanRe2Nm2-1)<.06);assert.ok(Math.abs(cm/s.centreMsd3DNm2-1)<.06,`MSD ${cm} / ${s.centreMsd3DNm2}`);assert.ok(Math.abs(mode-s.modeMeanNm)<.06);
});
test('unsupported times, intervals and parameters are rejected',()=>{
 for(const h of [0,-1,100001,NaN])assert.throws(()=>M.createPolymerTrajectory(q,h));for(const n of [0,2001,1.5])assert.throws(()=>M.createPolymerTrajectory(q,1,n));const t=M.createPolymerTrajectory(q,1,1);for(const s of [-1,2,NaN])assert.throws(()=>M.samplePolymerTrajectory(t,s));
});
test('adjacent user seeds preserve initial mode variance and time correlation',()=>{
 const prep={...q,beadCount:3,perturbationNm:0},s=C.polymerChainState(prep),n=4000;let x=0,y=0,xx=0,xy=0;
 for(let seed=1;seed<=n;seed++){const t=M.createPolymerTrajectory({...prep,seed},s.amplitudeTauNs,1),a=t.frames[0].modesNm[0],b=t.frames[1].modesNm[0];x+=a/n;y+=b/n;xx+=a*a/n;xy+=a*b/n;}
 const variance=s.modes[0].variancePerAxisNm2;assert.ok(Math.abs((xx-x*x)/variance-1)<.06,`initial variance ${xx-x*x} vs ${variance}`);assert.ok(Math.abs((xy-x*y)/(variance/Math.E)-1)<.08,`covariance ${xy-x*y} vs ${variance/Math.E}`);assert.ok(Math.abs(x)<.04&&Math.abs(y)<.04);
});
test('querying each stored timestamp selects that exact sample without an off-by-one frame',()=>{
 for(const horizon of [1,100,1234.567]){const t=M.createPolymerTrajectory({...q,beadCount:2},horizon,720);for(let i=0;i<t.frames.length;i++){const f=M.samplePolymerTrajectory(t,t.frames[i].timeNs);assert.equal(f.sampleIndex,i,`horizon ${horizon}, sample ${i}`);assert.equal(f.timeNs,t.frames[i].timeNs);}}
});
