import test from'node:test';import assert from'node:assert/strict';import{loadTs}from'./load-ts.mjs';
const R=await loadTs('src/lib/chemistry/oilCleanupRecord.ts'),M=await loadTs('src/lib/chemistry/oilCleanup.ts'),G=await loadTs('src/lib/chemistry/oilCleanupGeometry.ts'),trial={...M.defaultOilCleanup,guideSeconds:null,preTilt:0,note:''};
test('oil cleanup record preserves all guide stages and four correctly shaped tables',()=>{
 for(const t of [0,30,60,75,90,105,115,125,140,155,170,180]){const g=G.oilCleanupGuide(t),q={...g.inputs,guideSeconds:t,preTilt:g.preTilt,note:''};assert.doesNotThrow(()=>R.validateOilCleanupTrial(q));const rows=R.oilCleanupRows(q,0);assert.equal(rows.length,4);rows.forEach((table,i)=>table.forEach(row=>assert.equal(row.length,R.oilCleanupHeaders[i].length)));}
 assert.throws(()=>R.validateOilCleanupTrial({...trial,guideSeconds:90}));assert.throws(()=>R.validateOilCleanupTrial({...trial,guideSeconds:undefined}));assert.throws(()=>R.validateOilCleanupTrial({...trial,preTilt:1}));
});
test('36 worked substitutions distinguish water-film bias and undefined observations',()=>{
 const works=R.oilCleanupCalculations(trial);assert.equal(works.length,36);assert.equal(new Set(works.map(w=>w.key)).size,36);
 for(const key of ['wetMass','apparentGain','correctedGain','oilFraction'])assert.equal(works.find(w=>w.key===key).result,null);
 const noOil=R.oilCleanupCalculations({...trial,oilMl:0,pickup:1});assert.equal(noOil.find(w=>w.key==='correctedGain').result,0);assert.equal(noOil.find(w=>w.key==='apparentGain').result,1);assert.equal(noOil.find(w=>w.key==='totalPercent').result,null);
 const complete=R.oilCleanupCalculations({...trial,pickup:1,pourMl:180});assert.equal(complete.find(w=>w.key==='donorWater').result,0);assert.equal(complete.find(w=>w.key==='donorOil').result,0);
});
test('report bounds input-only records and escapes literal student text',()=>{
 const note='</script><img src=x onerror=alert(1)>',r={plan:note,conclusion:note,trials:[{...trial,note}]},html=R.oilCleanupReport(r);assert.ok(!html.includes(note));assert.ok(html.includes('&lt;img'));const payload=html.match(/<script id="oil-cleanup-record-inputs" type="application\/json">(.*?)<\/script>/s)[1];assert.deepEqual(JSON.parse(payload),r);assert.ok(!payload.includes('oilAfterG'));assert.throws(()=>R.validateOilCleanupRecord({...r,trials:Array(31).fill(trial)}));
});
