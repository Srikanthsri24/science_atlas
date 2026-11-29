import{writeFileSync}from'node:fs';import{loadTs}from'../../tests/load-ts.mjs';
const M=await loadTs('src/lib/chemistry/combustionTriangle.ts'),cases=[];
for(const fuelMmol of[0,.01,2])for(const oxygenMmol of[0,.02,4])for(const initialRiseK of[0,200,400])for(const fuelGate of[false,true])for(const oxygenGate of[false,true])for(const ignitionW of[0,1,2])for(const coolingWk of[0,.02])for(const seconds of[0,1e-9,10,120]){
 const inputs={fuelMmol,oxygenMmol,initialRiseK,history:[{seconds,fuelGate,oxygenGate,ignitionW,coolingWk}]};cases.push({inputs,state:M.combustionState(inputs)});
}
for(const seconds of Array.from({length:361},(_,i)=>i/2)){const inputs=M.combustionGuide(seconds).inputs;cases.push({guideSeconds:seconds,inputs,state:M.combustionState(inputs)});}
for(const history of[
 [{seconds:20,ignitionW:1},{seconds:30}],
 [{seconds:20,ignitionW:1},{seconds:20,fuelGate:false},{seconds:20,ignitionW:1}],
 [{seconds:20,ignitionW:1},{seconds:20,coolingWk:.02}],
 [{seconds:10,ignitionW:2},{seconds:0,oxygenGate:false}],
 [{seconds:120},{seconds:120},{seconds:120},{seconds:120},{seconds:120}],
]){const inputs={...M.defaultCombustion,history:history.map(r=>({...M.defaultCombustionControl,...r}))};cases.push({inputs,state:M.combustionState(inputs)});}
writeFileSync('reports/chemistry-expansion/CL-0127/core-reference-fixtures.json',JSON.stringify({cases}));console.log(cases.length,'cases exported');
