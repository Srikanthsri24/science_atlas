import{writeFileSync}from'node:fs';import{loadTs}from'../../tests/load-ts.mjs';
const M=await loadTs('src/lib/chemistry/biodegradation.ts'),G=await loadTs('src/lib/chemistry/biodegradationGeometry.ts'),cases=[];
const add=extra=>{const input={...M.defaultBiodegradation,...extra};cases.push({input,output:M.biodegradationState(input)});};
for(const initialCarbonMg of [0,1,10,20])for(const days of [0,1e-8,.01,1,28,60])for(const activity of [0,.01,.5,1])for(const fragmentDay of [0,.3])for(const biomassYield of [0,.6])for(const turnoverDay of [0,.001,.03,.08])add({initialCarbonMg,days,activity,fragmentDay,biomassYield,turnoverDay});
for(const turnoverDay of [.001-1e-12,.001,.001+1e-12])for(const days of [1e-8,1,28,60])add({turnoverDay,days});
let seed=131;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
for(let i=0;i<300;i++)add({initialCarbonMg:20*random(),days:60*random(),activity:random(),fragmentDay:.3*random(),biomassYield:.6*random(),turnoverDay:.08*random(),capture:.5+.5*random(),blankMgDay:.2*random()});
for(let guideSeconds=0;guideSeconds<=180;guideSeconds+=.5){const input=G.biodegradationGuide(guideSeconds).inputs;cases.push({input,output:M.biodegradationState(input),guideSeconds});}
writeFileSync(process.argv[2],JSON.stringify({cases}));console.log(`Exported ${cases.length} paired biodegradation reference cases including361guide samples`);
