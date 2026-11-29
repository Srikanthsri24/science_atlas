import test from'node:test';import assert from'node:assert/strict';import{loadTs}from'./load-ts.mjs';
const m=await loadTs('src/lib/chemistry/molarBasis.ts'),r=await loadTs('src/lib/chemistry/molarBasisRecord.ts');const trial=(patch={})=>({...m.defaultMolarBasis,seconds:200,note:'',guideSeconds:null,sequenceSeconds:null,...patch});
test('four tables separate physical references, observed inference and target preparation predictions',()=>{
 const record={...r.emptyMolarBasisRecord(),trials:[trial({specimen:'pentahydrate',assumedForm:'sulfate',purity:.8,applyPurity:false})]},tables=r.molarBasisTables(record);
 assert.equal(tables.length,4);assert.ok(tables.every(t=>t.rows.length===1));assert.equal(tables[2].rows[0][11],'No');assert.equal(tables[2].rows[0][12],'No');assert.equal(tables[2].rows[0][13],'Settled');
 assert.ok(tables[2].rows[0][5]>tables[2].rows[0][4]);
});
test('pre-settling observations stay pending while reference mass/composition remain available',()=>{
 for(const seconds of [0,30.4,120.8,134.9]){
 const q=trial({seconds}),t=r.molarBasisTables({...r.emptyMolarBasisRecord(),trials:[q]});assert.equal(t[2].rows[0][1],'Pending');assert.equal(t[2].rows[0][7],'Pending');
 assert.ok(!r.molarBasisCalculations(q).some(w=>w.key==='Correct amount from readout'));
 }
 assert.ok(r.molarBasisCalculations(trial({seconds:135})).some(w=>w.key==='Correct amount from readout'));
});
test('correct and assumed worked amounts independently follow formula and supplied fraction',()=>{
 const q=trial({specimen:'pentahydrate',assumedForm:'sulfate',massG:25,purity:.8,applyPurity:false}),w=r.molarBasisCalculations(q),get=k=>w.find(w=>w.key===k).result;
 assert.ok(Math.abs(get('Correct amount from readout')-20/249.677)<1e-12);
 assert.ok(Math.abs(get('Amount under selected assumptions')-25/159.602)<1e-12);
 assert.ok(Math.abs(get('Relative basis bias')-100*((25/159.602)/(20/249.677)-1))<1e-9);
 assert.ok(w.every(w=>w.formula&&w.substitution&&w.unit));
});
test('milligram substitution uses the exact integer readout grid instead of floating multiplication artifacts',()=>{
 const w=r.molarBasisCalculations(trial({massG:1.0005})).find(w=>w.key==='Equivalent milligram calculation');assert.ok(w.substitution.startsWith('(1001 mg / 1000'));assert.ok(!w.substitution.includes('999999'));
});
test('impossible and unresolved cases are distinguished rather than inventing a preparation',()=>{
 const q=trial({purity:0,applyPurity:false,targetMol:.1}),t=r.molarBasisTables({...r.emptyMolarBasisRecord(),trials:[q]});assert.equal(t[3].rows[0][2],'Impossible');assert.equal(t[2].rows[0][7],'Undefined');
 const w=r.molarBasisCalculations(q);assert.equal(w.find(w=>w.key==='Required specimen mass').result,null);assert.equal(w.find(w=>w.key==='Relative basis bias').result,null);
 const zero=r.molarBasisCalculations(trial({purity:0,targetMol:0}));assert.equal(zero.find(w=>w.key==='Required specimen mass').result,0);
});
test('record provenance rejects forged clocks, changed guide formulas and ambiguous modes',()=>{
 const g={...m.molarBasisGuide(70).inputs,note:'',guideSeconds:70,sequenceSeconds:null};assert.doesNotThrow(()=>r.validateMolarBasisRecord({...r.emptyMolarBasisRecord(),trials:[g]}));
 for(const bad of[{...g,massG:9},{...g,specimen:'salt'},{...g,guideSeconds:71},{...g,sequenceSeconds:1},trial({sequenceSeconds:30,seconds:40})])assert.throws(()=>r.validateMolarBasisRecord({...r.emptyMolarBasisRecord(),trials:[bad]}));
 const c={...m.molarBasisSequence(33,trial({specimen:'pentahydrate'})).inputs,note:'',guideSeconds:null,sequenceSeconds:33};assert.doesNotThrow(()=>r.validateMolarBasisRecord({...r.emptyMolarBasisRecord(),trials:[c]}));
});
test('standalone exam HTML escapes writing and recovers all original observation inputs',()=>{
 const record={...r.emptyMolarBasisRecord(),plan:'<img src=x onerror=alert(1)>',conclusion:'</script><script>alert(2)</script>',trials:[trial({note:'<b>literal</b>'}),trial({seconds:50,purity:0})]},html=r.molarBasisReport(record);
 assert.ok(!html.includes('<img src=x'));assert.ok(!html.includes('<script>alert(2)'));assert.ok(html.includes('&lt;b&gt;literal&lt;/b&gt;'));
 assert.deepEqual(JSON.parse(html.match(/id="molar-basis-record-inputs">(.*?)<\/script>/s)[1]),record);
 for(const heading of['Aim and apparatus','Prediction and plan','Procedure and precautions','Observations','Formula substitution and worked calculations','Result and conclusion','Assumptions and limitations'])assert.ok(html.includes(heading));
 assert.equal((html.match(/data-result=/g)||[]).length,record.trials.reduce((n,t)=>n+r.molarBasisCalculations(t).length,0));
});
test('invalid saved practical structures cannot silently become a valid measured record',()=>{
 for(const patch of[{version:2},{plan:3},{conclusion:null},{trials:Array(31).fill(trial())},{trials:[trial({note:5})]},{trials:[trial({purity:NaN})]}])assert.throws(()=>r.validateMolarBasisRecord({...r.emptyMolarBasisRecord(),...patch}));
});
