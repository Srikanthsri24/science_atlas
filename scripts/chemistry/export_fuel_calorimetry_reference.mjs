import{writeFileSync}from'node:fs';import{loadTs}from'../../tests/load-ts.mjs';
const M=await loadTs('src/lib/chemistry/fuelCalorimetry.ts'),cases=[];
for(const fuel of ['methanol','ethanol'])for(const fuelG of [0,.2,.4])for(const waterG of [50,250])for(const canJK of [20,80])for(const capture of [.1,.6])for(const lossWK of [0,1e-12,2])for(const seconds of [0,1e-9,50,99.999,100,200,240]){
 const input={fuel,fuelG,waterG,canJK,capture,lossWK,seconds};cases.push({input,output:M.fuelCalorimetryState(input)});
}
let seed=129;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
for(let i=0;i<250;i++){
 const input={fuel:i%2?'ethanol':'methanol',fuelG:.4*random(),waterG:50+200*random(),canJK:20+60*random(),capture:.1+.5*random(),lossWK:2*random(),seconds:240*random()};cases.push({input,output:M.fuelCalorimetryState(input)});
}
writeFileSync(process.argv[2],JSON.stringify({cases}));console.log(`Exported ${cases.length} calorimetry cases`);
