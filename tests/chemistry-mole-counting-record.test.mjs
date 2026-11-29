import test from'node:test';import assert from'node:assert/strict';import{loadTs}from'./load-ts.mjs';
const m=await loadTs('src/lib/chemistry/moleCounting.ts'),r=await loadTs('src/lib/chemistry/moleCountingRecord.ts');
const trial=(patch={})=>({...m.defaultMoleCounting,seconds:180,note:'',guideSeconds:null,sequenceSeconds:null,...patch});
test('settled observation tables name the entity and preserve unequal estimates at equal mass',()=>{
 const data={...r.emptyMoleCountingRecord(),trials:[trial({materialA:'water',materialB:'salt'})]},tables=r.moleCountingTables(data);
 assert.equal(tables.length,3);assert.equal(tables[1].rows[0][2],'molecules');assert.equal(tables[1].rows[1][2],'formula units');
 assert.ok(tables[2].rows[0][5]>tables[2].rows[1][5]);assert.equal(tables[2].rows[0][10],'Settled reference');
});
test('pre-settling records retain current inventories but never fabricate observed counts',()=>{
 const q=trial({seconds:50}),tables=r.moleCountingTables({...r.emptyMoleCountingRecord(),trials:[q]});
 assert.ok(tables[1].rows[0][8]>0);assert.equal(tables[2].rows[0][2],'Pending');
 assert.ok(!r.moleCountingCalculations(q).some(w=>w.key==='Amount inferred from readout'));
});
test('readout-based substitutions independently match mass-to-mole and specified-entity relations',()=>{
 for(const materialA of ['copper','carbon','water','salt']){
 const q=trial({materialA,massG:10,gridG:.01}),w=r.moleCountingCalculations(q).filter(w=>w.sample==='A'),get=k=>w.find(w=>w.key===k).result;
 const M=m.moleMaterials[materialA].molarMassGmol;
 assert.ok(Math.abs(get('Amount inferred from readout')-10/M)<1e-12);
 assert.ok(Math.abs(get('Entity estimate inferred from readout')/(10/M*6.02214076e23)-1)<1e-12);
 assert.ok(w.every(w=>w.formula&&w.substitution&&w.unit));
 }
});
test('zero/unresolved ratios remain undefined in workings and tables',()=>{
 const q=trial({massG:.001,gridG:.1}),w=r.moleCountingCalculations(q);
 assert.equal(w.find(w=>w.key==='Readout specified-entity ratio').result,null);
 const empty=r.moleCountingCalculations(trial({massG:0}));assert.equal(empty.find(w=>w.key==='Reference specified-entity ratio').result,null);
});
test('record provenance rejects forged guide and chosen clocks without discarding valid manual controls',()=>{
 const valid={...m.moleCountingGuide(55).inputs,note:'',guideSeconds:55,sequenceSeconds:null};assert.doesNotThrow(()=>r.validateMoleCountingRecord({...r.emptyMoleCountingRecord(),trials:[valid]}));
 for(const forged of [{...valid,massG:11},{...valid,guideSeconds:56},{...valid,sequenceSeconds:1},trial({seconds:40,sequenceSeconds:20}),trial({guideSeconds:181}),trial({note:5})])assert.throws(()=>r.validateMoleCountingRecord({...r.emptyMoleCountingRecord(),trials:[forged]}));
 const chosen={...m.moleCountingSequence(20,{...m.defaultMoleCounting,materialA:'salt'}).inputs,note:'',guideSeconds:null,sequenceSeconds:20};assert.doesNotThrow(()=>r.validateMoleCountingRecord({...r.emptyMoleCountingRecord(),trials:[chosen]}));
});
test('standalone exam output escapes prose and roundtrips exact observation inputs safely',()=>{
 const rec={...r.emptyMoleCountingRecord(),plan:'<img src=x onerror=alert(1)>',conclusion:'</script><script>alert(2)</script>',trials:[trial({note:'<b>literal</b>'}),trial({seconds:50})]},html=r.moleCountingReport(rec);
 assert.ok(!html.includes('<img src=x'));assert.ok(!html.includes('<script>alert(2)'));assert.ok(html.includes('&lt;b&gt;literal&lt;/b&gt;'));
 assert.deepEqual(JSON.parse(html.match(/id="mole-counting-record-inputs">(.*?)<\/script>/s)[1]),rec);
 for(const title of ['Aim and apparatus','Prediction and plan','Procedure and precautions','Observations','Formula substitution and worked calculations','Result and conclusion','Assumptions and limitations'])assert.ok(html.includes(title));
 assert.ok(html.includes('602214076000000000000000'));
 assert.equal((html.match(/data-result=/g)||[]).length,r.moleCountingCalculations(rec.trials[0]).length+r.moleCountingCalculations(rec.trials[1]).length);
});
test('malformed practical fields and over-capacity trial arrays are rejected',()=>{
 for(const patch of [{version:2},{plan:null},{conclusion:3},{trials:Array(31).fill(trial())},{trials:[trial({seconds:Infinity})]}])assert.throws(()=>r.validateMoleCountingRecord({...r.emptyMoleCountingRecord(),...patch}));
});
