import {writeFileSync} from 'node:fs';
import {loadTs} from '../../tests/load-ts.mjs';
const M=await loadTs('src/lib/chemistry/combustionChannels.ts');
const cases=[];
for(const channel of ['complete','carbon-monoxide','solid-carbon'])for(const fuelMmol of [0,1e-12,.001,.1,.3,1,2])for(const oxygenMmol of [0,1e-12,.001,.1,.7,1.5,2,4])for(const conversion of [0,1e-9,.01,.333333333333,.5,.99,1]){
 const input={channel,fuelMmol,oxygenMmol,conversion};cases.push({input,output:M.combustionChannelState(input)});
}
let seed=128;
const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
for(let i=0;i<1000;i++){
 const input={channel:['complete','carbon-monoxide','solid-carbon'][i%3],fuelMmol:2*random(),oxygenMmol:4*random(),conversion:i%2?1:random()};
 cases.push({input,output:M.combustionChannelState(input)});
}
writeFileSync(process.argv[2],JSON.stringify({cases},null,2));
console.log(`Exported ${cases.length} selected-channel cases`);
