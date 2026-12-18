import fs from 'node:fs';import assert from 'node:assert/strict';import {loadTs} from '../../../tests/load-ts.mjs';
const R=await loadTs('src/lib/chemistry/concentrationGradientRecord.ts'),dir='reports/chemistry-redesign/CL-0164';
for(const name of ['production','legacy']){
const html=fs.readFileSync(`${dir}/${name}-practical.html`,'utf8');
const r=R.validateGradientRecord(JSON.parse(html.match(/id="concentration-gradient-inputs">([\s\S]*?)<\/script>/)[1]));
const tables=JSON.parse(fs.readFileSync(`${dir}/${name}-tables-dom.json`)),work=JSON.parse(fs.readFileSync(`${dir}/${name}-workings-dom.json`)),writing=JSON.parse(fs.readFileSync(`${dir}/${name}-writing-dom.json`));
assert.equal(r.trials.length,30);assert.deepEqual(R.gradientTables(r).map(t=>({title:t.title,headers:t.headers,rows:t.rows.map(row=>row.map(R.gradientDisplay))})),tables);
for(let i=0;i<30;i++)assert.deepEqual(R.gradientCalculations(r.trials[i]).map(w=>({key:w.key,formula:w.formula,code:w.substitution+' = '+(w.result===null?w.status==='pending'?'Pending window completion':'Not applicable: initially uniform':R.gradientDisplay(w.result)+' '+(w.unit==='1'?'(dimensionless)':w.unit)),result:String(w.result??w.status),status:w.status,unit:w.unit})),work[i].work);
assert.equal(writing.find(e=>e.label==='Gradient practical plan').value,r.plan);assert.equal(writing.find(e=>e.label==='Gradient practical conclusion').value,r.conclusion);for(let i=0;i<30;i++)assert.equal(writing.find(e=>e.label===`Gradient observation note ${i+1}`).value,r.trials[i].note);
const out={trials:30,cells:tables.reduce((n,t)=>n+t.rows.flat().length,0),workings:work.reduce((n,t)=>n+t.work.length,0),writing:32,modelVersusActualUI:'exact'};fs.writeFileSync(`${dir}/${name}-model-audit.json`,JSON.stringify(out,null,2)+'\n');console.log(out);

}
