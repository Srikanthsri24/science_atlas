import {writeFileSync} from 'node:fs';
import {loadTs} from '../../tests/load-ts.mjs';
const M=await loadTs('src/lib/chemistry/particleSizeScale.ts'),rows=[];
for(const aNm of [.2,.5,50,100000])for(const bNm of [.2,50,100000])for(const cNm of [.2,5000,100000])for(const fieldFactor of [1.2,4,20])for(const zoomMix of [0,.25,.5,.75,1])for(const probePhase of [0,.5,1]){
 const inputs={aNm,bNm,cNm,fieldFactor,zoomMix,probePhase};rows.push({inputs,state:M.particleSizeState(inputs)});
}
for(let seconds=0;seconds<=180;seconds+=.5){const inputs=M.particleSizeGuide(seconds).inputs;rows.push({inputs,state:M.particleSizeState(inputs)});}
for(let seconds=0;seconds<=120;seconds+=.5){const inputs=M.particleSizeSequence(seconds,{...M.defaultParticleSize,aNm:100000,bNm:50,cNm:.2}).inputs;rows.push({inputs,state:M.particleSizeState(inputs)});}
writeFileSync('reports/chemistry-expansion/CL-0141/numerical-cases.json',JSON.stringify(rows));console.log(`${rows.length} particle-size cases exported`);
