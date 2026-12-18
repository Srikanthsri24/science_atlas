import fs from 'node:fs';import assert from 'node:assert/strict';import {loadTs} from '../../../tests/load-ts.mjs';
const R=await loadTs('src/lib/chemistry/magnesiumOxidationRecord.ts'),E=await loadTs('src/lib/chemistry/studio/oxidationLedgerExperience.ts'),dir='reports/chemistry-redesign/CL-0167';
for(const name of ['production','legacy']){
const html=fs.readFileSync(`${dir}/${name}-practical.html`,'utf8');
const r=R.validateMagnesiumRecord(JSON.parse(html.match(/id="magnesium-oxidation-inputs">([\s\S]*?)<\/script>/)[1]));
const tables=JSON.parse(fs.readFileSync(`${dir}/${name}-tables-dom.json`)),work=JSON.parse(fs.readFileSync(`${dir}/${name}-workings-dom.json`)),writing=JSON.parse(fs.readFileSync(`${dir}/${name}-writing-dom.json`));
assert.equal(r.trials.length,30);assert.deepEqual(R.magnesiumTables(r).map(t=>({title:t.title,headers:t.headers,rows:t.rows})),tables);
let maxRawDifference=0;
for(let i=0;i<30;i++){const expected=E.oxidationLedgerCalculations(r.trials[i].inputs).map(w=>({key:w.key,formula:w.formula,code:w.substitution+' = '+(w.result===null?w.status==='pending'?'Pending observation':'Unsupported formula assumptions':R.magnesiumDisplay(w.result)+' '+(w.unit==='1'?'(dimensionless)':w.unit)),result:String(w.result??w.status),status:w.status,unit:w.unit}));assert.equal(expected.length,work[i].work.length);for(let j=0;j<expected.length;j++){const {result:er,...e}=expected[j],{result:ar,...a}=work[i].work[j];assert.deepEqual(e,a);if(Number.isFinite(+er)&&Number.isFinite(+ar)){const d=Math.abs(+er-(+ar));maxRawDifference=Math.max(maxRawDifference,d);assert.ok(d<=1e-12*Math.max(1,Math.abs(+er)),`raw numerical discrepancy trial${i+1} ${e.key}`)}else assert.equal(er,ar)}}
assert.equal(writing.find(e=>e.label==='Magnesium practical plan').value,r.plan);assert.equal(writing.find(e=>e.label==='Magnesium practical conclusion').value,r.conclusion);for(let i=0;i<30;i++)assert.equal(writing.find(e=>e.label===`Magnesium observation note ${i+1}`).value,r.trials[i].note);
const out={trials:30,cells:tables.reduce((n,t)=>n+t.rows.flat().length,0),workings:work.reduce((n,t)=>n+t.work.length,0),writing:32,visibleModelVersusActualUI:'exact',rawBrowserNodeMaximumDifference:maxRawDifference,rawTolerance:'1e-12 × max(1,absolute expected value); platform floating-point functions'};fs.writeFileSync(`${dir}/${name}-model-audit.json`,JSON.stringify(out,null,2)+'\n');console.log(out);

}
