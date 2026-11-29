import{writeFileSync}from'node:fs';import{loadTs}from'../../tests/load-ts.mjs';const M=await loadTs('src/lib/chemistry/carbonAdsorption.ts'),G=await loadTs('src/lib/chemistry/carbonAdsorptionGeometry.ts'),cases=[];
const add=extra=>{const input={...M.defaultCarbonAdsorption,...extra};cases.push({input,output:M.carbonAdsorptionState(input)});};
for(const volumeMl of [50,250,500])for(const initialMgL of [0,1,100])for(const carbonG of [0,.01,.5,5])for(const capacityMgG of [0,40])for(const affinityLMg of [0,.001,.2])for(const minutes of [0,60])for(const transfer of [0,.5,1])add({volumeMl,initialMgL,carbonG,capacityMgG,affinityLMg,minutes,transfer});
for(const initialMgL of [1e-12,1e-6,100])for(const affinityLMg of [1e-12,.2])for(const minutes of [1e-8,60])add({initialMgL,affinityLMg,minutes,carbonG:5,capacityMgG:40,volumeMl:50});
let seed=132;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
for(let i=0;i<400;i++)add({volumeMl:50+450*random(),initialMgL:100*random(),carbonG:5*random(),capacityMgG:40*random(),affinityLMg:.2*random(),rateMin:.5*random(),minutes:60*random(),transfer:random()});
for(let guideSeconds=0;guideSeconds<=180;guideSeconds+=.5){const input=G.carbonAdsorptionGuide(guideSeconds).inputs;cases.push({input,output:M.carbonAdsorptionState(input),guideSeconds});}
writeFileSync(process.argv[2],JSON.stringify({cases}));console.log(`Exported ${cases.length} finite adsorption/contact/separation cases including361guide samples`);
