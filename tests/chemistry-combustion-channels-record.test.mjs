import test from 'node:test';
import assert from 'node:assert/strict';
import {loadTs} from './load-ts.mjs';
const R=await loadTs('src/lib/chemistry/combustionChannelsRecord.ts');
const trial={channel:'complete',fuelMmol:1,oxygenMmol:2,conversion:1,guideSeconds:null,note:''};
test('worked substitutions retain units, finite outcomes and all observation tables',()=>{
 for(const channel of ['complete','carbon-monoxide','solid-carbon']){
  const q={...trial,channel},works=R.channelCalculations(q),rows=R.channelRows(q,0);
  assert.equal(works.length,20);assert.equal(works.find(x=>x.key==='release').unit,'J');
  assert.ok(works.every(x=>Number.isFinite(x.result)&&x.substitution.length));
  assert.equal(rows.length,3);assert.equal(rows[2].length,3);
  rows.forEach((table,i)=>table.forEach(row=>assert.equal(row.length,R.channelHeaders[i].length)));
 }
});
test('guided provenance requires the exact guide preparation and progress',()=>{
 assert.doesNotThrow(()=>R.validateChannelTrial({...trial,guideSeconds:50}));
 assert.doesNotThrow(()=>R.validateChannelTrial({...trial,channel:'carbon-monoxide',guideSeconds:110}));
 for(const q of [{...trial,guideSeconds:110},{...trial,guideSeconds:50,fuelMmol:.5},{...trial,guideSeconds:undefined},{...trial,guideSeconds:181}])assert.throws(()=>R.validateChannelTrial(q));
});
test('standalone exam report escapes student content and contains input-only data',()=>{
 const note='</script><img src=x onerror=alert(1)>',r={plan:note,conclusion:note,trials:[{...trial,note}]};
 const html=R.channelReport(r);assert.ok(!html.includes(note));assert.ok(html.includes('&lt;img'));
 const json=html.match(/<script id="combustion-channels-record-inputs" type="application\/json">(.*?)<\/script>/s)[1];
 assert.deepEqual(JSON.parse(json),r);assert.ok(!json.includes('releasedJ'));
 assert.throws(()=>R.validateChannelRecord({...r,trials:Array(41).fill(trial)}));
});
