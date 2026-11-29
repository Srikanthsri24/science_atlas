import test from'node:test';import assert from'node:assert/strict';import{runInNewContext}from'node:vm';import{loadTs}from'./load-ts.mjs';
const M=await loadTs('src/lib/chemistry/combustionTriangle.ts'),R=await loadTs('src/lib/chemistry/combustionTriangleRecord.ts');
const manual=(q={})=>({...M.defaultCombustion,...q,guideBase:null,guideSeconds:null,note:''});
test('four observation tables retain chronology, stocks, thermal reference and event durations',()=>{
 const q={...M.combustionGuide(180).inputs,guideBase:M.defaultCombustion,guideSeconds:180,note:'Cooling complete'},rows=R.combustionRows(q,0),s=M.combustionState(q);
 assert.deepEqual(rows.map(t=>t.length),[1,1,1,s.intervals.length]);
 rows.forEach((table,i)=>table.forEach(row=>assert.equal(row.length,R.combustionHeaders[i].length)));
 assert.equal(rows[1][0].at(-1),'No');assert.equal(rows[0][0][5],'Verified guided reference');
 assert.ok(rows[0][0][6].includes('closed'));assert.ok(s.intervals.some(i=>i.event==='thermal extinction'));
});
test('every displayed arithmetic substitution evaluates to its result, including small positive loss and cooling tail',()=>{
 for(const q of [manual(),manual({history:[{...M.defaultCombustionControl,seconds:1e-9,ignitionW:1}]}),manual({fuelMmol:.01,oxygenMmol:.02,history:[{...M.defaultCombustionControl,seconds:120,ignitionW:1}]}),M.combustionGuide(180).inputs]){
  const blocks=R.combustionCalculations(q);assert.equal(blocks.length,26+8*M.combustionState(q).intervals.length);
  for(const b of blocks){const calculated=runInNewContext(b.substitution,{exp:Math.exp,expm1:Math.expm1});const allowance=b.key==='residual'?1e-11:Math.abs(b.result)*8e-12;assert.ok(Math.abs(calculated-b.result)<=allowance,`${b.key}: ${calculated} != ${b.result}`);}
 }
});
test('manual and guide provenance cannot be confused or forged',()=>{
 const g={...M.combustionGuide(100).inputs,guideBase:M.defaultCombustion,guideSeconds:100,note:''};assert.deepEqual(R.validateCombustionTrial(g),g);assert.ok(R.combustionSnapshotLabel(g).includes('before verification'));
 assert.throws(()=>R.validateCombustionTrial({...g,guideSeconds:170}));assert.throws(()=>R.validateCombustionTrial({...manual(),guideBase:M.defaultCombustion}));assert.throws(()=>R.validateCombustionTrial({...manual(),guideSeconds:undefined}));
});
test('standalone exam report escapes literal notes, retains all inputs and limits oversized notebooks',()=>{
 const text='</script><img src=x onerror="alert(1)"> & literal note',record={plan:text,conclusion:text,trials:[{...manual(),note:text},{...M.combustionGuide(180).inputs,guideBase:M.defaultCombustion,guideSeconds:180,note:''}]};
 const html=R.combustionReport(record);assert.equal((html.match(/<table>/g)||[]).length,4);assert.ok(!html.includes('<img'));assert.deepEqual(JSON.parse(html.match(/id="combustion-triangle-record-inputs">([\s\S]*?)<\/script>/)[1]),record);
 assert.throws(()=>R.validateCombustionRecord({trials:Array.from({length:41},()=>manual())}));
});
