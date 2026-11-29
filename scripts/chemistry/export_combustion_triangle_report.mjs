import{writeFileSync}from'node:fs';import{loadTs}from'../../tests/load-ts.mjs';
const M=await loadTs('src/lib/chemistry/combustionTriangle.ts'),R=await loadTs('src/lib/chemistry/combustionTriangleRecord.ts'),trials=[];
const control=(seconds,extra={})=>({...M.defaultCombustionControl,seconds,...extra});
for(const extra of[
 {},{history:[control(120)]},{history:[control(20,{ignitionW:1})]},
 {history:[control(20,{ignitionW:1}),control(30)]},
 {history:[control(20,{ignitionW:1}),control(20,{fuelGate:false})]},
 {history:[control(20,{ignitionW:1}),control(20,{oxygenGate:false})]},
 {history:[control(20,{ignitionW:1}),control(20,{coolingWk:.02})]},
 {fuelMmol:0,history:[control(20,{ignitionW:1})]},
 {oxygenMmol:0,history:[control(20,{ignitionW:1})]},
 {fuelMmol:.01,oxygenMmol:.02,history:[control(120,{ignitionW:1})]},
 {fuelMmol:.01,oxygenMmol:4,history:[control(120,{ignitionW:1})]},
 {fuelMmol:2,oxygenMmol:.02,history:[control(120,{ignitionW:1})]},
 {history:[control(1e-9,{ignitionW:1})]},
 {initialRiseK:1,history:[control(120,{fuelGate:false,coolingWk:.02})]},
 {initialRiseK:400,history:[control(10),control(0,{oxygenGate:false})]},
 ])trials.push({...M.defaultCombustion,...extra,guideBase:null,guideSeconds:null,note:'<test> & literal observation'});
for(const guideSeconds of[0,20,22.5,40,60,70,80,90,100,110,120,130,140,150,160,169.9,170,180])trials.push({...M.combustionGuide(guideSeconds).inputs,guideBase:M.defaultCombustion,guideSeconds,note:'Guide'});
writeFileSync('reports/chemistry-expansion/CL-0127/report-fixture.html',R.combustionReport({plan:'Test ingredients and heat feedback with separate material and energy accounts.',conclusion:'Distinguish ignition from sustained combustion and state every reference limitation.',trials}));console.log(trials.length,'observations exported');
