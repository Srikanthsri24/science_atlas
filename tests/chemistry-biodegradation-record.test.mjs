import test from'node:test';import assert from'node:assert/strict';import{loadTs}from'./load-ts.mjs';
const R=await loadTs('src/lib/chemistry/biodegradationRecord.ts'),M=await loadTs('src/lib/chemistry/biodegradation.ts'),G=await loadTs('src/lib/chemistry/biodegradationGeometry.ts');const trial={...M.defaultBiodegradation,guideSeconds:null,note:''};
test('paired notebook preserves preparation provenance and all table shapes',()=>{
 for(const t of [0,30,59,60,90,119,120,150,180]){const q={...G.biodegradationGuide(t).inputs,guideSeconds:t,note:''};assert.doesNotThrow(()=>R.validateBiodegradationTrial(q));const rows=R.biodegradationRows(q,0);assert.deepEqual(rows.map(x=>x.length),[1,2,2,2]);rows.forEach((table,i)=>table.forEach(row=>assert.equal(row.length,R.biodegradationHeaders[i].length)));}
 assert.throws(()=>R.validateBiodegradationTrial({...trial,guideSeconds:90}));assert.throws(()=>R.validateBiodegradationTrial({...trial,guideSeconds:undefined}));
});
test('both references provide24worked substitutions and explicit undefined normalization',()=>{
 for(const group of R.biodegradationCalculations(trial)){assert.equal(group.workings.length,24);assert.equal(new Set(group.workings.map(w=>w.key)).size,24);assert.ok(group.workings.every(w=>Number.isFinite(w.result)));}
 for(const group of R.biodegradationCalculations({...trial,initialCarbonMg:0}))for(const key of ['mineralized','capturedPercent','grossPercent','fragmented'])assert.equal(group.workings.find(w=>w.key===key).result,null);
});
test('exam report includes inputs only and safely preserves bounded student writing',()=>{
 const note='</script><img src=x onerror=alert(1)>',r={plan:note,conclusion:note,trials:[{...trial,note}]},html=R.biodegradationReport(r);assert.ok(!html.includes(note));assert.ok(html.includes('&lt;img'));const payload=html.match(/<script id="biodegradation-record-inputs" type="application\/json">(.*?)<\/script>/s)[1];assert.deepEqual(JSON.parse(payload),r);assert.ok(!payload.includes('mineralizedPercent'));assert.throws(()=>R.validateBiodegradationRecord({...r,trials:Array(31).fill(trial)}));
});
