import test from'node:test';import assert from'node:assert/strict';import{loadTs}from'./load-ts.mjs';
const R=await loadTs('src/lib/chemistry/oxygenBudgetRecord.ts'),M=await loadTs('src/lib/chemistry/oxygenBudget.ts'),G=await loadTs('src/lib/chemistry/oxygenBudgetGeometry.ts');
const trial={...M.defaultOxygenBudget,guideSeconds:null,note:''};
test('report preserves guide provenance and all observation table shapes',()=>{
 for(const t of [0,7,30,50,85,105,135,155,170,180]){
  const g=G.oxygenBudgetGuide(t),q={...g.inputs,guideSeconds:t,note:''};assert.doesNotThrow(()=>R.validateOxygenBudgetTrial(q));
  const rows=R.oxygenBudgetRows(q,0);rows.forEach((table,i)=>table.forEach(row=>assert.equal(row.length,R.oxygenBudgetHeaders[i].length)));
 }
 assert.throws(()=>R.validateOxygenBudgetTrial({...trial,guideSeconds:155}));assert.throws(()=>R.validateOxygenBudgetTrial({...trial,guideSeconds:undefined}));
});
test('undefined normalized quantities remain distinct from an empty or point region',()=>{
 const none=R.oxygenBudgetCalculations({...trial,fuelMmol:0});for(const key of ['availableRatio','budget','area','coverage'])assert.equal(none.find(w=>w.key===key).result,null);
 const poor=R.oxygenBudgetCalculations({...trial,oxygenMmol:.5}),point=R.oxygenBudgetCalculations({...trial,oxygenMmol:1});assert.equal(poor.find(w=>w.key==='area').result,0);assert.equal(point.find(w=>w.key==='area').result,0);
 assert.notEqual(M.oxygenBudgetState({...trial,oxygenMmol:.5}).region.status,M.oxygenBudgetState({...trial,oxygenMmol:1}).region.status);
 const near=R.oxygenBudgetCalculations({...trial,oxygenMmol:1.5-1e-12}).find(w=>w.key==='fuelLeft');assert.ok(near.result>0);assert.ok(near.substitution.includes('min('));
});
test('exam export is bounded, input-only and escapes literal HTML writing',()=>{
 const note='</script><img src=x onerror=alert(1)>',record={plan:note,conclusion:note,trials:[{...trial,note}]},html=R.oxygenBudgetReport(record);
 assert.ok(!html.includes(note));assert.ok(html.includes('&lt;img'));const data=html.match(/<script id="oxygen-budget-record-inputs" type="application\/json">(.*?)<\/script>/s)[1];assert.deepEqual(JSON.parse(data),record);assert.ok(!data.includes('releaseJ'));
 assert.throws(()=>R.validateOxygenBudgetRecord({...record,trials:Array(41).fill(trial)}));
});
