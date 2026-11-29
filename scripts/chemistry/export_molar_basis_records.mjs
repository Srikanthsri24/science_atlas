import {readFileSync,writeFileSync} from 'node:fs';
import {loadTs} from '../../tests/load-ts.mjs';
const records=await loadTs('src/lib/chemistry/molarBasisRecord.ts');
const cases=JSON.parse(readFileSync('reports/chemistry-expansion/CL-0150/numerical-cases.json','utf8'));
const rows=cases.map(({inputs})=>{
 const record={version:1,plan:'Independent arithmetic audit',conclusion:'',trials:[{...inputs,note:'Reference case',guideSeconds:null,sequenceSeconds:null}]};
 return {inputs,workings:records.molarBasisCalculations(inputs),tables:records.molarBasisTables(record)};
});
writeFileSync('reports/chemistry-expansion/CL-0150/practical-cases.json',JSON.stringify(rows));
console.log(`Exported ${rows.length} worked calculation and four-table practical cases`);
