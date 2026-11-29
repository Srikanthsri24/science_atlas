import test from'node:test';import assert from'node:assert/strict';import{loadTs}from'./load-ts.mjs';
const R=await loadTs('src/lib/chemistry/carbonAdsorptionRecord.ts'),M=await loadTs('src/lib/chemistry/carbonAdsorption.ts'),G=await loadTs('src/lib/chemistry/carbonAdsorptionGeometry.ts'),trial={...M.defaultCarbonAdsorption,guideSeconds:null,note:''};
test('adsorption record preserves guide snapshots and all four observation tables',()=>{
 for(const t of [0,30,65,90,120,140,160,180]){const q={...G.carbonAdsorptionGuide(t).inputs,guideSeconds:t,note:''};assert.doesNotThrow(()=>R.validateCarbonAdsorptionTrial(q));const rows=R.carbonAdsorptionRows(q,0);assert.equal(rows.length,4);rows.forEach((table,i)=>table.forEach(row=>assert.equal(row.length,R.carbonAdsorptionHeaders[i].length)));}
 assert.throws(()=>R.validateCarbonAdsorptionTrial({...trial,guideSeconds:90}));assert.throws(()=>R.validateCarbonAdsorptionTrial({...trial,guideSeconds:undefined}));
});
test('thirty worked substitutions keep unavailable capacities and clear-filtrate readings distinct',()=>{
 const works=R.carbonAdsorptionCalculations(trial);assert.equal(works.length,30);assert.equal(new Set(works.map(w=>w.key)).size,30);
 for(const k of ['filtrate','absorbance','transmission'])assert.equal(works.find(w=>w.key===k).result,null);
 const noCarbon=R.carbonAdsorptionCalculations({...trial,carbonG:0,transfer:1});assert.equal(noCarbon.find(w=>w.key==='loading').result,null);assert.equal(noCarbon.find(w=>w.key==='filtrate').result,40);
 const pure=R.carbonAdsorptionCalculations({...trial,initialMgL:0,transfer:1});assert.equal(pure.find(w=>w.key==='removal').result,null);assert.equal(pure.find(w=>w.key==='transmission').result,100);
});
test('exam report is bounded, input-only and preserves literal student writing safely',()=>{
 const note='</script><img src=x onerror=alert(1)>',r={plan:note,conclusion:note,trials:[{...trial,note}]},html=R.carbonAdsorptionReport(r);assert.ok(!html.includes(note));assert.ok(html.includes('&lt;img'));const payload=html.match(/<script id="carbon-adsorption-record-inputs" type="application\/json">(.*?)<\/script>/s)[1];assert.deepEqual(JSON.parse(payload),r);assert.ok(!payload.includes('equilibriumMgL'));assert.throws(()=>R.validateCarbonAdsorptionRecord({...r,trials:Array(31).fill(trial)}));
});
