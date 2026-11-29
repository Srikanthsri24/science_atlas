import{writeFileSync}from'node:fs';import{loadTs}from'../../tests/load-ts.mjs';const M=await loadTs('src/lib/chemistry/oilCleanup.ts'),cases=[];
const add=extra=>{const input={...M.defaultOilCleanup,...extra};cases.push({input,output:M.oilCleanupState(input)});};
for(const waterMl of [50,100,150])for(const oilMl of [0,10,30])for(const sorbentG of [0,1,3])for(const capacityGG of [0,10])for(const rateMin of [0,.3])for(const minutes of [0,30])for(const filmMlG of [0,3])for(const [pickup,pourMl]of [[0,0],[.5,0],[1,0],[1,5],[1,180]])add({waterMl,oilMl,sorbentG,capacityGG,rateMin,minutes,filmMlG,pickup,pourMl});
for(const pourMl of [10-1e-12,10,10+1e-12,110-1e-12,110,110+1e-12])add({oilMl:10,sorbentG:0,pickup:1,pourMl});
for(const oilMl of [1e-12,1e-6,30])for(const minutes of [1e-8,30])add({oilMl,minutes,rateMin:.3,pickup:1,pourMl:180});
let seed=133;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
for(let i=0;i<400;i++)add({waterMl:50+100*random(),oilMl:30*random(),sorbentG:3*random(),capacityGG:10*random(),rateMin:.3*random(),minutes:30*random(),filmMlG:3*random(),pickup:1,pourMl:i%2?180:180*random()});
writeFileSync(process.argv[2],JSON.stringify({cases}));console.log(`Exported ${cases.length} oil recovery/film/top-decantation cases`);
