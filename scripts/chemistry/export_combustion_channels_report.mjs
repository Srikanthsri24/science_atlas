import {writeFileSync} from 'node:fs';
import {loadTs} from '../../tests/load-ts.mjs';
const R=await loadTs('src/lib/chemistry/combustionChannelsRecord.ts');
const G=await loadTs('src/lib/chemistry/combustionChannelsGeometry.ts');
const trials=[];
for(const channel of ['complete','carbon-monoxide','solid-carbon'])for(const [fuelMmol,oxygenMmol,conversion] of [[0,0,0],[1,2,1],[2,.1,1],[.1,4,.5],[1e-12,1e-12,.01],[2,4,.333333333333]])trials.push({channel,fuelMmol,oxygenMmol,conversion,guideSeconds:null,note:'Compare every product, remaining reactants and C/H/O accounts.'});
for(const guideSeconds of [0,10,30,50,60,90,110,120,150,170,180]){const g=G.combustionChannelGuide(guideSeconds);trials.push({channel:g.channel,fuelMmol:1,oxygenMmol:2,conversion:g.conversion,guideSeconds,note:'Guided observation'});}
writeFileSync(process.argv[2],R.channelReport({plan:'Keep preparation constant; change the explicit channel.',conclusion:'Compare selected products and reference heat without predicting real exhaust.',trials}));
console.log(`Exported ${trials.length} report observations`);
