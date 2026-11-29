import test from'node:test';import assert from'node:assert/strict';import{loadTs}from'./load-ts.mjs';
const C=await loadTs('src/lib/chemistry/polymerChain.ts'),G=await loadTs('src/lib/chemistry/polymerChainGeometry.ts'),R=await loadTs('src/lib/chemistry/polymerChainRecord.ts'),trial={...C.defaultPolymerChain,elapsedNs:15,referenceCount:10,horizonNs:100,sampleCount:10,guideSeconds:null,note:''};
test('record observations use actual stored samples rather than interpolated drawing time',()=>{
 const results=R.polymerChainTrialResults(trial);assert.equal(results.length,2);for(const p of results){assert.equal(p.sample.timeNs,10);assert.equal(p.state.inputs.elapsedNs,10);assert.equal(p.sample.interpolated,false);assert.equal(p.beadRows.length,p.state.inputs.beadCount);}
 const rows=R.polymerChainRows(trial,0);assert.equal(rows.length,4);rows.forEach((table,i)=>table.forEach(row=>assert.equal(row.length,R.polymerChainHeaders[i].length)));assert.equal(rows[0][0][10],15);assert.equal(rows[1][0][2],10);
});
test('guided records preserve explicit preparation, window, seed and requested time provenance',()=>{
 for(const seconds of [0,15,60,100,145,180]){const g=G.polymerChainGuide(seconds),q={...g.inputs,referenceCount:g.referenceCount,horizonNs:g.horizonNs,sampleCount:720,guideSeconds:seconds,note:''};assert.doesNotThrow(()=>R.validatePolymerChainTrial(q));}
 assert.throws(()=>R.validatePolymerChainTrial({...trial,guideSeconds:60}));assert.throws(()=>R.validatePolymerChainTrial({...trial,sampleCount:0}));assert.throws(()=>R.validatePolymerChainTrial({...trial,referenceCount:2.5}));assert.throws(()=>R.validatePolymerChainTrial({...trial,elapsedNs:101}));
});
test('each reference and selected sample has30 unique worked substitutions',()=>{
 const groups=R.polymerChainCalculations(trial);for(const g of groups){assert.equal(g.workings.length,30);assert.equal(new Set(g.workings.map(w=>w.key)).size,30);assert.ok(g.workings.every(w=>Number.isFinite(w.result)));assert.equal(g.actualTimeNs,10);}
 const zero=R.polymerChainCalculations({...trial,elapsedNs:0,perturbationNm:0});for(const g of zero){assert.equal(g.workings.find(w=>w.key==='msd3').result,0);assert.equal(g.workings.find(w=>w.key==='meanMode').result,0);assert.equal(g.workings.find(w=>w.key==='sampleCentre3').result,0);}
});
test('bounded input-only exam reports preserve literal writing without active markup',()=>{
 const note='</script><img src=x onerror=alert(1)>',r={plan:note,conclusion:note,trials:[{...trial,note}]},html=R.polymerChainReport(r);assert.ok(!html.includes(note));assert.ok(html.includes('&lt;img'));const payload=html.match(/<script id="polymer-chain-record-inputs" type="application\/json">(.*?)<\/script>/s)[1];assert.deepEqual(JSON.parse(payload),r);assert.ok(!payload.includes('relativeNm'));assert.throws(()=>R.validatePolymerChainRecord({...r,trials:Array(31).fill(trial)}));assert.equal((html.match(/<article /g)||[]).length,60);
});
