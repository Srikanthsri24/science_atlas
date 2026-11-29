import test from'node:test';import assert from'node:assert/strict';import{loadTs}from'./load-ts.mjs';
const R=await loadTs('src/lib/chemistry/fuelCalorimetryRecord.ts'),M=await loadTs('src/lib/chemistry/fuelCalorimetry.ts'),G=await loadTs('src/lib/chemistry/fuelCalorimetryGeometry.ts');
const trial={...M.defaultFuelCalorimetry,station:'weigh-before',guideSeconds:null,note:''};
test('records require a real station and consistent exact guided provenance',()=>{
 for(const bad of [{...trial,station:undefined},{...trial,station:'weigh-after'},{...trial,seconds:10},{...trial,guideSeconds:40}])assert.throws(()=>R.validateCalorimetryTrial(bad));
 for(const t of [5,40,75,85,95,130,165,175,180]){const g=G.fuelCalorimetryGuide(t);assert.doesNotThrow(()=>R.validateCalorimetryTrial({...g.inputs,station:g.station,guideSeconds:t,note:''}));}
});
test('zero-fuel per-gram workings remain undefined and after-exhaustion account reconstructs reference',()=>{
 const zero=R.calorimetryCalculations(trial);for(const key of ['apparentWater','apparentStored','reconstructed'])assert.equal(zero.find(w=>w.key===key).result,null);
 assert.equal(zero.find(w=>w.key==='balanceMass').result,null);
 const works=R.calorimetryCalculations({...trial,seconds:120}),ref=works.find(w=>w.key==='reference').result,reconstructed=works.find(w=>w.key==='reconstructed').result;
 assert.ok(Math.abs(ref-reconstructed)<1e-9);assert.ok(works.find(w=>w.key==='apparentWater').result<ref);assert.ok(works.find(w=>w.key==='coolingLoss').result>0);
 assert.equal(works.find(w=>w.key==='balanceMass').result,.2);
 const rows=R.calorimetryRows({...trial,seconds:120,station:'weigh-after'},0);rows.forEach((table,i)=>table.forEach(row=>assert.equal(row.length,R.calorimetryHeaders[i].length)));
});
test('notebook export is input-only, bounded and escapes literal HTML notes',()=>{
 const note='</script><img src=x onerror=alert(1)>',record={plan:note,conclusion:note,trials:[{...trial,note}]},html=R.calorimetryReport(record);
 assert.ok(!html.includes(note));assert.ok(html.includes('&lt;img'));const payload=html.match(/<script id="fuel-calorimetry-record-inputs" type="application\/json">(.*?)<\/script>/s)[1];assert.deepEqual(JSON.parse(payload),record);assert.ok(!payload.includes('chemicalJ'));
 assert.throws(()=>R.validateCalorimetryRecord({...record,trials:Array(41).fill(trial)}));
});
