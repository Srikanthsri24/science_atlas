import {fuelCalorimetryState,validateFuelCalorimetry,calorimetryLossKernel,calorimetryReference,type FuelCalorimetryInputs} from './fuelCalorimetry';
import {fuelCalorimetryGeometry,fuelCalorimetryGuide,type CalorimetryStation} from './fuelCalorimetryGeometry';
export interface CalorimetryTrial extends FuelCalorimetryInputs{station:CalorimetryStation;guideSeconds:number|null;note:string}
export interface CalorimetryRecord{plan:string;conclusion:string;trials:CalorimetryTrial[]}
const clean=(v:unknown)=>typeof v==='string'?v.slice(0,4000):'';
const esc=(v:unknown)=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function validateCalorimetryTrial(raw:unknown):CalorimetryTrial{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new TypeError('Calorimetry observation required');
 const r=raw as CalorimetryTrial,q=validateFuelCalorimetry(r);
 if(!['heat','weigh-before','weigh-after'].includes(r.station))throw new RangeError('Explicit observation station required');
 fuelCalorimetryGeometry(q,r.station);
 if(r.guideSeconds!==null){
  if(typeof r.guideSeconds!=='number')throw new TypeError('Explicit guide time or manual null required');
  const g=fuelCalorimetryGuide(r.guideSeconds);
  if(JSON.stringify(q)!==JSON.stringify(g.inputs)||r.station!==g.station)throw new RangeError('Observation differs from its guided preparation/time');
 }
 return{...q,station:r.station,guideSeconds:r.guideSeconds,note:clean(r.note)};
}
export function validateCalorimetryRecord(raw:unknown):CalorimetryRecord{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new TypeError('Calorimetry notebook required');
 const r=raw as CalorimetryRecord;if(!Array.isArray(r.trials)||r.trials.length>40)throw new RangeError('At most40observations');
 return{plan:clean(r.plan),conclusion:clean(r.conclusion),trials:r.trials.map(validateCalorimetryTrial)};
}
export const calorimetryHeaders=[
 ['Trial','Fuel','Prepared fuel / g','Water / g','Can / J K−1','Capture fraction','Loss / W K−1','Model time / s','Station','Guide seconds or manual','Observation'],
 ['Trial','Initial burner / g','Current burner / g','Fuel burned / g','Fuel remaining / g','Exhaustion time / s','Heating time / s','Cooling time / s'],
 ['Trial','Temperature / °C','Rise / K','Water / J K−1','Total / J K−1','Water heat / J','Can heat / J','Heating loss / J','Cooling loss / J','Uncaptured / J','Chemical reference / J','Balance residual / J'],
 ['Trial','Reference / J g−1','Water-only apparent / J g−1','Water+can stored / J g−1','Known-model reconstruction / J g−1'],
];
export function calorimetryRows(raw:CalorimetryTrial,index:number){
 const q=validateCalorimetryTrial(raw),s=fuelCalorimetryState(q),n=index+1,available=(v:number|null)=>v===null?'Undefined: no fuel burned':v;
 return[
 [[n,s.fuel.title,q.fuelG,q.waterG,q.canJK,q.capture,q.lossWK,q.seconds,q.station,q.guideSeconds??'Manual',q.note]],
 [[n,s.beforeBurnerG,s.afterBurnerG,s.burnedG,s.remainingFuelG,s.exhaustionS,s.burningS,s.coolingS]],
 [[n,s.temperatureC,s.riseK,s.waterJK,s.totalJK,s.waterJ,s.canJ,s.heatingLossJ,s.coolingLossJ,s.escapedJ,s.chemicalJ,s.energyResidualJ]],
 [[n,s.referenceJg,available(s.apparentWaterJg),available(s.capturedStoredJg),available(s.reconstructedReferenceJg)]],
 ];
}
export interface CalorimetryWorking{key:string;title:string;formula:string;substitution:string;result:number|null;unit:string}
export function calorimetryCalculations(raw:FuelCalorimetryInputs):CalorimetryWorking[]{
 const s=fuelCalorimetryState(raw),q=s.inputs,k=calorimetryReference,out:CalorimetryWorking[]=[];
 const add=(key:string,title:string,formula:string,substitution:string,result:number|null,unit:string)=>out.push({key,title,formula,substitution,result,unit});
 add('reference','Gross standard-reference fuel heat','e = −ΔcH° × 1000 / M',`-(${s.fuel.combustionKJmol}) * 1000 / ${s.fuel.molarMassG}`,s.referenceJg,'J/g');
 add('waterCapacity','Water heat capacity','Cw = mw cw',`${q.waterG} * ${k.waterJgK}`,s.waterJK,'J/K');
 add('totalCapacity','Combined water+can capacity','C = Cw + Ccan',`${s.waterJK} + ${q.canJK}`,s.totalJK,'J/K');
 add('exhaustion','Time to use finite fuel','tex = mf / r',`${q.fuelG} / ${k.burnRateGs}`,s.exhaustionS,'s');
 add('burnTime','Heating duration','tb = min(t, tex)',`min(${q.seconds}, ${s.exhaustionS})`,s.burningS,'s');
 add('coolTime','Post-exhaustion duration','tc = t − tb',`${q.seconds} - ${s.burningS}`,s.coolingS,'s');
 add('burned','Fuel actually used','mb = min(mf, r t)',`min(${q.fuelG}, ${k.burnRateGs} * ${q.seconds})`,s.burnedG,'g');
 add('remaining','Fuel left','mleft = mf − mb',`${q.fuelG} - ${s.burnedG}`,s.remainingFuelG,'g');
 add('before','Burner before heating','B0 = tare + mf',`${k.burnerTareG} + ${q.fuelG}`,s.beforeBurnerG,'g');
 add('after','Current burner mass','B = tare + mleft',`${k.burnerTareG} + ${s.remainingFuelG}`,s.afterBurnerG,'g');
 add('balanceMass','Mass difference for the exhausted-burner weighing','mb,weighed = B0 − Bafter (after fuel exhaustion only)',s.remainingFuelG===0?`${s.beforeBurnerG} - ${s.afterBurnerG}`:'Unavailable until the unlit exhausted-burner weighing',s.remainingFuelG===0?s.burnedG:null,'g');
 add('chemical','Chemical reference release','Qref = mb e',`${s.burnedG} * ${s.referenceJg}`,s.chemicalJ,'J');
 add('captured','Captured reference energy','Qcapture = η Qref',`${q.capture} * ${s.chemicalJ}`,s.capturedJ,'J');
 add('escaped','Uncaptured reference energy','Qescape = (1 − η) Qref',`(1 - ${q.capture}) * ${s.chemicalJ}`,s.escapedJ,'J');
 add('decay','Cooling rate constant','λ = G / C',`${q.lossWK} / ${s.totalJK}`,s.decayS,'1/s');
 add('heatingDecay','Heating decay argument','xh = λ tb',`${s.decayS} * ${s.burningS}`,s.heatingDecay,'1');
 add('coolingDecay','Cooling decay argument','xc = λ tc',`${s.decayS} * ${s.coolingS}`,s.coolingDecay,'1');
 add('phi','Analytic retention factor','φ(x) = (1 − exp(−x))/x; φ(0)=1',s.heatingDecay===0?'1':`-expm1(-${s.heatingDecay}) / ${s.heatingDecay}`,s.phi,'1');
 add('endHeating','Energy at fuel exhaustion or current heating time','Eh = Qcapture φ',`${s.capturedJ} * ${s.phi}`,s.endHeatingJ,'J');
 add('lossKernel','Stable heating-loss factor','K(x) = x + exp(−x) − 1; evaluated with a small-x series',`${s.heatingDecay} + expm1(-${s.heatingDecay})`,calorimetryLossKernel(s.heatingDecay),'1');
 add('heatingLoss','Heat lost during heating','Lh = Qcapture [xh − (1 − exp(−xh))] / xh; Lh(0)=0',s.heatingDecay===0?'0':`${s.capturedJ} * ${calorimetryLossKernel(s.heatingDecay)} / ${s.heatingDecay}`,s.heatingLossJ,'J');
 add('stored','Current water+can stored energy','E = Eh exp(−xc)',`${s.endHeatingJ} * exp(-${s.coolingDecay})`,s.storedJ,'J');
 add('coolingLoss','Heat lost after heating stops','Lc = Eh [1 − exp(−xc)]',`${s.endHeatingJ} * (-expm1(-${s.coolingDecay}))`,s.coolingLossJ,'J');
 add('totalLoss','Total heat lost to surroundings','L = Lh + Lc',`${s.heatingLossJ} + ${s.coolingLossJ}`,s.lossJ,'J');
 add('rise','Water and can temperature rise','ΔT = E / C',`${s.storedJ} / ${s.totalJK}`,s.riseK,'K');
 add('temperature','Current thermometer temperature','T = T0 + ΔT',`${k.ambientC} + ${s.riseK}`,s.temperatureC,'°C');
 add('waterHeat','Heat stored in water','Qw = mw cw ΔT',`${q.waterG} * ${k.waterJgK} * ${s.riseK}`,s.waterJ,'J');
 add('canHeat','Heat stored in can','Qcan = Ccan ΔT',`${q.canJK} * ${s.riseK}`,s.canJ,'J');
 add('apparentWater','School water-only estimate','ew,app = Qw / mb',s.burnedG?`${s.waterJ} / ${s.burnedG}`:'Undefined: no fuel burned',s.apparentWaterJg,'J/g');
 add('apparentStored','Water+can stored energy per gram','estore = E / mb',s.burnedG?`${s.storedJ} / ${s.burnedG}`:'Undefined: no fuel burned',s.capturedStoredJg,'J/g');
 add('reconstructed','Reference reconstructed with known model capture/loss','emodel = (E + L) / (η mb)',s.burnedG?`(${s.storedJ} + ${s.lossJ}) / (${q.capture} * ${s.burnedG})`:'Undefined: no fuel burned',s.reconstructedReferenceJg,'J/g');
 add('balance','Complete model energy residual','R = Qref − Qescape − L − E',`${s.chemicalJ} - ${s.escapedJ} - ${s.lossJ} - ${s.storedJ}`,s.energyResidualJ,'J');
 return out;
}
export const calorimetryProcedure=[
 'State the aim and predict which selected fuel reference transfers more heat per gram. Keep prepared fuel, water mass, can capacity, capture and heat loss identical for the first comparison.',
 'Use the before-weighing station at model time zero. Record the unlit burner mass, fuel identity and water starting temperature of20°C.',
 'Move the virtual burner to the supported heating station. Start the model, observe the stirred water thermometer and pause at chosen times. Mid-heating burner mass is a calculated account; the balance is empty while heating.',
 'Record fuel used, remaining fuel, thermometer temperature, water and can energy and model time. Fuel consumption rate0.002g/s is prescribed, not measured combustion kinetics.',
 'After all prepared fuel is exhausted, the flame stops. Continue observing cooling. Move the unlit reference burner to the after-weighing station; note that the virtual model does not predict burner-body cooling or physical handling safety.',
 'Calculate ΔT, water heat using mw×4.18×ΔT, can heat using Ccan×ΔT and apparent water heat per gram of burned fuel. Include the substituted numerical values and units.',
 'Repeat for the other fuel at the same preparation. Then vary capture or loss in a fresh trial. Explain why water-only apparent heat can change even though the selected reference heat per gram remains fixed.',
 'Write a result and conclusion. Use the known-model reconstruction only when explicitly assuming the capture and loss parameters; ordinary temperature and mass readings alone do not determine these corrections.',
];
export const calorimetryLimitations=[
 'Virtual investigation only; the app is not a physical alcohol-burning procedure or handling-safety assessment.',
 'Selected gross combustion reference has liquid-water products at standard conditions. The apparatus does not collect condensed exhaust water; unrecovered reference energy includes exhaust/phase energy. Do not silently substitute gas-water combustion heats.',
 'Capture fraction, loss conductance, burn rate, can heat capacity and complete combustion are explicit teaching assumptions, not measured real apparatus calibration. Standard-reference fuel enthalpy is held constant; temperature-dependent reaction/exhaust enthalpy is not calculated.',
 'A constant4.18J/(gK) water heat capacity and one uniform water/can temperature are used. No evaporation, boiling, spatial gradients or thermometer lag is modeled. Supported corners stay below boiling.',
 'The displayed water temperature is not a flame temperature. Flow arrows, flame flicker, stirrer motion and cutaway geometry explain the model; they do not solve fluid dynamics.',
 'Observation tables and substitutions retain model values; screen readouts round them for readability. No claim of actual balance/thermometer resolution or propagated experimental uncertainty is made.',
 'Per-gram results are undefined when no fuel has burned. A model reconstruction using known capture/loss is not an independently measured fuel heating value.',
];
export function calorimetryReport(raw:CalorimetryRecord){
 const r=validateCalorimetryRecord(raw),sets=r.trials.map(calorimetryRows);
 const table=(headers:string[],rows:unknown[][])=>`<table><thead><tr>${headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
 const data=JSON.stringify(r).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CL-0129 fuel calorimetry practical</title><style>body{font:16px/1.6 system-ui;max-width:1100px;margin:auto;padding:24px;color:#172238}table{border-collapse:collapse;display:block;overflow:auto;width:100%;margin:24px 0}td,th{border:1px solid #cbd5e1;padding:8px;text-align:left}p,code{overflow-wrap:anywhere}@media print{body{font-size:11px;padding:0}table{display:table;font-size:9px}article{break-inside:avoid}}</style><h1>Fuel calorimetry: practical report</h1><p>Science Atlas360° · VisionariesAI Labs Private Limited · CL-0129</p><h2>Aim</h2><p>Compare selected fuel reference energy per gram and distinguish water-only apparent heat from water/can storage and heat losses.</p><h2>Apparatus</h2><p>Virtual spirit burner, supported copper-coloured can, stirred water, thermometer, balance and numerical energy accounts.</p><h2>Prediction and plan</h2><p>${esc(r.plan)}</p><h2>Procedure</h2><ol>${calorimetryProcedure.map(x=>`<li>${esc(x)}</li>`).join('')}</ol><h2>Observation tables</h2>${calorimetryHeaders.map((h,i)=>table(h,sets.flatMap(rows=>rows[i]))).join('')}<h2>Formulas and worked calculations</h2>${r.trials.map((q,i)=>`<section><h3>Observation${i+1}</h3>${calorimetryCalculations(q).map(w=>`<article data-working="${esc(w.key)}"><strong>${esc(w.title)}</strong><p>${esc(w.formula)}</p><code>${esc(w.substitution)} = <span data-result="${w.result===null?'null':w.result}">${w.result===null?'Undefined':w.result}</span> ${esc(w.unit)}</code></article>`).join('')}</section>`).join('')}<h2>Result and conclusion</h2><p>${esc(r.conclusion)}</p><h2>Precautions and limitations</h2><ul>${calorimetryLimitations.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><script id="fuel-calorimetry-record-inputs" type="application/json">${data}</script></html>`;
}
