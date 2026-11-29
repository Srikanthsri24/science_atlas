import test from 'node:test';
import assert from 'node:assert/strict';
import {loadTs} from './load-ts.mjs';
const m=await loadTs('src/lib/chemistry/fixedMassRatio.ts');
const r=await loadTs('src/lib/chemistry/fixedMassRatioRecord.ts');
const trial=(overrides={})=>({...m.defaultFixedMassRatio,seconds:220,note:'Cooled',guideSeconds:null,sequenceSeconds:null,...overrides});
test('record preserves separate complete, partial and blank evidence',()=>{
 const record={...r.emptyFixedRatioRecord(),trials:[trial(),trial({completionB:.5}),trial({massBG:0})]};
 const table=r.fixedRatioTables(record)[1];
 assert.equal(table.rows.length,6);
 assert.equal(table.rows[0][9],'Eligible');
 assert.equal(table.rows[3][9],'Not eligible');
 assert.match(table.rows[3][10],/Mixed/);
 assert.equal(table.rows[5][6],'Undefined');
 assert.equal(table.rows[5][8],'Unbounded');
});
test('pending cooled readings are never exported as observations or observed workings',()=>{
 for(const seconds of [15,45,100,165,185,194.99]){
 const record={...r.emptyFixedRatioRecord(),trials:[trial({seconds})]};
 assert.equal(r.fixedRatioTables(record)[1].rows[0][3],'Pending');
 assert.ok(!r.fixedRatioCalculations(record.trials[0]).some(w=>w.key==='Recorded residue'));
 }
 assert.ok(r.fixedRatioCalculations(trial({seconds:195})).some(w=>w.key==='Recorded residue'));
});
test('worked observed masses and ratio match independent stoichiometry within readout cells',()=>{
 for(const mass of [.5,1.35,2,4.99])for(const gridG of [.001,.01,.1]){
 const w=r.fixedRatioCalculations(trial({massAG:mass,gridG})).filter(v=>v.sample==='A');
 const get=key=>w.find(v=>v.key===key).result;
 const copper=mass*63.546/79.545,oxygen=mass*15.999/79.545;
 assert.ok(Math.abs(get('Recorded residue')-copper)<=gridG/2+1e-12);
 assert.ok(Math.abs(get('Recorded oxygen loss')-oxygen)<=gridG+1e-12);
 assert.ok(get('Correlated readout lower bound')<=63.546/15.999);
 const upper=get('Correlated readout upper bound');
 assert.ok(upper===null||upper>=63.546/15.999);
 }
});
test('zero capture and unresolved loss remain explicitly undefined',()=>{
 const w=r.fixedRatioCalculations(trial({captureFraction:0,completionB:0}));
 assert.equal(w.find(v=>v.sample==='B'&&v.key.startsWith('Apparent ratio')).result,null);
 assert.equal(w.find(v=>v.sample==='B'&&v.key==='Correlated readout upper bound').result,null);
 assert.equal(w.find(v=>v.sample==='A'&&v.key==='Capture-corrected oxygen estimate').result,null);
});
test('exam HTML escapes prose, embeds safe recoverable data and includes standalone sections',()=>{
 const record={...r.emptyFixedRatioRecord(),plan:'<img src=x onerror=alert(1)>',conclusion:'</script><script>alert(2)</script>',trials:[trial({note:'<b>literal</b>'})]};
 const html=r.fixedRatioReport(record);
 assert.ok(!html.includes('<img src=x'));
 assert.ok(!html.includes('<script>alert(2)'));
 assert.ok(html.includes('&lt;b&gt;literal&lt;/b&gt;'));
 const embedded=html.match(/id="fixed-ratio-record-inputs">(.*?)<\/script>/s)[1];
 assert.deepEqual(JSON.parse(embedded),record);
 for(const title of ['Aim and apparatus','Prediction and plan','Procedure and precautions','Observation tables','Formula substitution and worked calculations','Result and conclusion','Assumptions and limitations'])assert.ok(html.includes(title));
 assert.equal((html.match(/data-result=/g)||[]).length,52);
});
test('malformed saved records are rejected without silently replacing evidence',()=>{
 for(const change of [{version:2},{plan:null},{conclusion:4},{trials:Array(31).fill(trial())},{trials:[trial({note:3})]},{trials:[trial({guideSeconds:181})]},{trials:[trial({sequenceSeconds:NaN})]},{trials:[trial({gridG:.02})]}])assert.throws(()=>r.validateFixedRatioRecord({...r.emptyFixedRatioRecord(),...change}));
});
