import{oxygenBudgetState,validateOxygenBudget,type OxygenBudgetInputs}from'./oxygenBudget';
import{oxygenBudgetGuide}from'./oxygenBudgetGeometry';
export interface OxygenBudgetTrial extends OxygenBudgetInputs{guideSeconds:number|null;note:string}
export interface OxygenBudgetRecord{plan:string;conclusion:string;trials:OxygenBudgetTrial[]}
const clean=(v:unknown)=>typeof v==='string'?v.slice(0,4000):'';
const esc=(v:unknown)=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function validateOxygenBudgetTrial(raw:unknown):OxygenBudgetTrial{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new TypeError('Oxygen-budget observation required');
 const r=raw as OxygenBudgetTrial,q=validateOxygenBudget(r);
 if(r.guideSeconds!==null){if(typeof r.guideSeconds!=='number')throw new TypeError('Explicit guide time or manual null required');if(JSON.stringify(q)!==JSON.stringify(oxygenBudgetGuide(r.guideSeconds).inputs))throw new RangeError('Guide snapshot does not match its recorded preparation/time');}
 return{...q,guideSeconds:r.guideSeconds,note:clean(r.note)};
}
export function validateOxygenBudgetRecord(raw:unknown):OxygenBudgetRecord{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new TypeError('Oxygen-budget notebook required');
 const r=raw as OxygenBudgetRecord;if(!Array.isArray(r.trials)||r.trials.length>40)throw new RangeError('At most 40 observations');
 return{plan:clean(r.plan),conclusion:clean(r.conclusion),trials:r.trials.map(validateOxygenBudgetTrial)};
}
export const oxygenBudgetHeaders=[
 ['Trial','Initial CH4 / mmol','Initial O2 / mmol','CO2 C fraction','CO C fraction','C reference fraction','Conversion fraction','Guide seconds or manual','Observation'],
 ['Trial','Capacity / mmol','Reacted CH4 / mmol','CH4 left / mmol','O2 left / mmol','CO2 / mmol','CO / mmol','C reference / mmol','H2O(g) / mmol','O2 used / mmol','Reference ΔH / kJ mol−1','Release / J'],
 ['Trial','Element','Before / mmol atoms','After / mmol atoms','After minus before / mmol atoms'],
 ['Trial','Available O2/CH4','Budget b','O2 for all fuel / mmol','Chosen full conversion fits?','Region area','Geometric coverage fraction','Region meaning'],
 ['Trial','Corner','CO2 carbon fraction x','CO carbon fraction y'],
];
const available=(n:number|null)=>n===null?'Undefined: no prepared fuel':n;
export function oxygenBudgetRows(raw:OxygenBudgetTrial,index:number){
 const q=validateOxygenBudgetTrial(raw),s=oxygenBudgetState(q),n=index+1;
 return[
 [[n,q.fuelMmol,q.oxygenMmol,q.co2Fraction,q.coFraction,s.carbonFraction,q.conversion,q.guideSeconds??'Manual',q.note]],
 [[n,s.capacityMmol,s.extentMmol,s.fuelRemainingMmol,s.oxygenRemainingMmol,s.co2Mmol,s.coMmol,s.carbonMmol,s.waterGasMmol,s.oxygenUsedMmol,s.deltaHKJmol,s.releaseJ]],
 (['C','H','O']as const).map(e=>[n,e,s.before[e],s.after[e],s.after[e]-s.before[e]]),
 [[n,available(s.region.oxygenPerFuel),available(s.region.budget),s.oxygenForAllMmol,s.selectedFullConversionPossible===null?'Undefined: no prepared fuel':s.selectedFullConversionPossible?'Yes':'No',available(s.region.area),available(s.region.coverage),s.region.status]],
 s.region.vertices.map(([x,y],i)=>[n,i+1,x,y]),
 ];
}
export interface OxygenBudgetWorking{key:string;title:string;formula:string;substitution:string;result:number|null;unit:string}
export function oxygenBudgetCalculations(raw:OxygenBudgetInputs):OxygenBudgetWorking[]{
 const s=oxygenBudgetState(raw),q=s.inputs,r=s.region,out:OxygenBudgetWorking[]=[];
 const ratioExpression=`(1 + ${q.co2Fraction} + ${q.coFraction} / 2)`;
 const extentExpression=`(${q.conversion} * min(${q.fuelMmol}, ${q.oxygenMmol} / ${ratioExpression}))`;
 const add=(key:string,title:string,formula:string,substitution:string,result:number|null,unit='mmol')=>out.push({key,title,formula,substitution,result,unit});
 add('carbonFraction','Carbon-reference fraction','z = 1 − x − y',`1 - ${q.co2Fraction} - ${q.coFraction}`,s.carbonFraction,'1');
 add('ratio','Oxygen needed per reacted methane','r = 1 + x + y/2',`1 + ${q.co2Fraction} + ${q.coFraction} / 2`,s.requiredRatio,'mol/mol');
 add('demand','Oxygen needed for all prepared fuel','Oall = F r',`${q.fuelMmol} * ${s.requiredRatio}`,s.oxygenForAllMmol);
 add('capacity','Permitted reaction capacity','ξmax = min(F, O/r)',`min(${q.fuelMmol}, ${q.oxygenMmol} / ${s.requiredRatio})`,s.capacityMmol);
 add('extent','Actual prescribed extent','ξ = f ξmax',`${q.conversion} * ${s.capacityMmol}`,s.extentMmol);
 add('fuelLeft','Unreacted methane','Fleft = F − f min(F,O/r); use original inputs near exhaustion',`${q.fuelMmol} - ${extentExpression}`,s.fuelRemainingMmol);
 add('oxygenUsed','Oxygen consumed','Oused = r ξ',`${ratioExpression} * ${extentExpression}`,s.oxygenUsedMmol);
 add('oxygenLeft','Oxygen left','Oleft = O − r f min(F,O/r); use original inputs near exhaustion',`${q.oxygenMmol} - ${ratioExpression} * ${extentExpression}`,s.oxygenRemainingMmol);
 add('co2','Carbon dioxide product','nCO2 = x ξ',`${q.co2Fraction} * ${s.extentMmol}`,s.co2Mmol);
 add('co','Carbon monoxide product','nCO = y ξ',`${q.coFraction} * ${s.extentMmol}`,s.coMmol);
 add('carbon','Graphite-reference product','nC = z ξ',`${s.carbonFraction} * ${s.extentMmol}`,s.carbonMmol);
 add('water','Gas-water product','nW = 2ξ',`2 * ${s.extentMmol}`,s.waterGasMmol);
 add('enthalpy','Mixture gas-water reaction reference','ΔH° = xhCO2 + yhCO + 2hW − hCH4',`${q.co2Fraction} * (-393.51) + ${q.coFraction} * (-110.53) + 2 * (-241.826) - (-74.87)`,s.deltaHKJmol,'kJ/mol');
 add('release','Positive reference heat release','Q = −ΔH° ξ; mmol × kJ/mol = J',`-(${s.deltaHKJmol}) * ${s.extentMmol}`,s.releaseJ,'J');
 add('availableRatio','Available oxygen per prepared methane','R = O/F',q.fuelMmol?`${q.oxygenMmol} / ${q.fuelMmol}`:'Undefined: no prepared fuel',r.oxygenPerFuel,'mol/mol');
 add('budget','Full-fuel-conversion half-plane limit','b = (O − F)/F; x + y/2 ≤ b',q.fuelMmol?`(${q.oxygenMmol} - ${q.fuelMmol}) / ${q.fuelMmol}`:'Undefined: no prepared fuel',r.budget,'1');
 const b=r.budget,areaSub=b===null?'Undefined: no prepared fuel':b<=0?'0':b>=1?'0.5':b<=.5?`${b} * ${b}`:`0.5 - (1 - ${b}) * (1 - ${b})`;
 add('area','Permitted-region geometric area','A = 0 if b≤0; b² if 0 < b ≤ 0.5; 0.5−(1−b)² if 0.5 < b < 1; 0.5 if b ≥ 1',areaSub,r.area,'1');
 add('coverage','Geometric fraction of the full triangle','g = A / 0.5 (not a probability)',r.area===null?'Undefined: no prepared fuel':`${r.area} / 0.5`,r.coverage,'1');
 add('carbonBefore','Prepared carbon atoms','Cbefore = F',`${q.fuelMmol}`,s.before.C,'mmol atoms');
 add('carbonAfter','Accounted carbon atoms','Cafter = Fleft + nCO2 + nCO + nC',`${s.fuelRemainingMmol} + ${s.co2Mmol} + ${s.coMmol} + ${s.carbonMmol}`,s.after.C,'mmol atoms');
 add('hydrogenBefore','Prepared hydrogen atoms','Hbefore = 4F',`4 * ${q.fuelMmol}`,s.before.H,'mmol atoms');
 add('hydrogenAfter','Accounted hydrogen atoms','Hafter = 4Fleft + 2nW',`4 * ${s.fuelRemainingMmol} + 2 * ${s.waterGasMmol}`,s.after.H,'mmol atoms');
 add('oxygenBefore','Prepared oxygen atoms','Obefore = 2O',`2 * ${q.oxygenMmol}`,s.before.O,'mmol atoms');
 add('oxygenAfter','Accounted oxygen atoms','Oafter = 2Oleft + 2nCO2 + nCO + nW',`2 * ${s.oxygenRemainingMmol} + 2 * ${s.co2Mmol} + ${s.coMmol} + ${s.waterGasMmol}`,s.after.O,'mmol atoms');
 return out;
}
export const oxygenBudgetProcedure=[
 'Predict which carbon allocations can fit a chosen oxygen budget. Record initial methane and oxygen amounts, the chosen CO2/CO fractions and the remaining carbon-reference fraction.',
 'Prepare an allocation with the triangle or labelled controls. Changing preparation or allocation starts a fresh reference comparison; it does not relabel products of a previous physical reaction. Save the previous observation first.',
 'Inspect the green region for full conversion of all prepared methane. A single valid corner can have zero geometric area; no prepared fuel gives undefined normalized feasibility. Coverage is not a probability.',
 'Advance the prescribed conversion fraction and record all remaining reactants and products. A fraction of 1 means all permitted extent, which can leave unreacted methane if oxygen is insufficient.',
 'Calculate r=1+x+y/2, capacity=min(F,O/r), reacted extent and every product. Check C, H and O separately and apply the mixture gas-water reference enthalpy to the actual reacted amount.',
 'Compare 1 mmol methane / 1.5 mmol oxygen with the CO allocation and with a half-CO2/half-carbon-reference allocation. Record both observations: same oxygen consumption, different selected products and heat.',
 'Vary only the oxygen preparation and inspect how the feasible region changes. Write a conclusion distinguishing an element-balance constraint from an actual combustion-yield prediction.',
];
export const oxygenBudgetLimitations=[
 'Virtual reference bookkeeping only. Actual CO/soot yields, equilibrium, flame colour, temperature, kinetics and handling safety are not predicted.',
 'All reacted hydrogen is assigned to H2O(g). Other hydrogen-containing products are outside this selected family. Below one mole oxygen per mole fuel, this family cannot fully convert the prepared methane.',
 'The carbon allocation is explicit. Oxygen supply alone does not select a unique actual product mixture, including when excess oxygen remains in a formal selected balance.',
 'Green means enough oxygen for full-fuel conversion in the stated family. A selection outside green can still describe partial conversion with unreacted methane. Geometric area/coverage is not experimental probability.',
 'Graphite-reference carbon is not calibrated real soot. Product bars are amount accounts on a shared 0–4 mmol scale, not gas volumes, liquid levels or selective collection traps.',
 'Formation enthalpies use gas-water standard references, held constant. This is not the liquid-water calorimetry basis of CL-0129 or a temperature-dependent exhaust calculation.',
 'Canonical decimal stoichiometry is exact before floating display conversion. Worked substitutions and displayed values have finite output precision; no physical instrument uncertainty or molecular-scale measurement is certified.',
];
export function oxygenBudgetReport(raw:OxygenBudgetRecord){
 const r=validateOxygenBudgetRecord(raw),sets=r.trials.map(oxygenBudgetRows);
 const table=(headers:string[],rows:unknown[][])=>`<table><thead><tr>${headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
 const payload=JSON.stringify(r).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CL-0130 oxygen-budget practical</title><style>body{font:16px/1.6 system-ui;max-width:1100px;margin:auto;padding:24px;color:#172238}table{border-collapse:collapse;display:block;overflow:auto;width:100%;margin:24px 0}td,th{border:1px solid #cbd5e1;padding:8px;text-align:left}p,code{overflow-wrap:anywhere}@media print{body{padding:0;font-size:11px}table{display:table;font-size:9px}article{break-inside:avoid}}</style><h1>Oxygen availability and selected combustion products</h1><p>Science Atlas 360° · VisionariesAI Labs Private Limited · CL-0130</p><h2>Aim</h2><p>Investigate how finite oxygen constrains product allocations and permitted conversion without assuming a unique real combustion yield.</p><h2>Apparatus</h2><p>Virtual amount-metered methane/oxygen reservoirs, interactive carbon-allocation triangle and separate conceptual product counters.</p><h2>Prediction and plan</h2><p>${esc(r.plan)}</p><h2>Procedure</h2><ol>${oxygenBudgetProcedure.map(x=>`<li>${esc(x)}</li>`).join('')}</ol><h2>Observation tables</h2>${oxygenBudgetHeaders.map((h,i)=>table(h,sets.flatMap(row=>row[i]))).join('')}<h2>Formulas and worked substitutions</h2>${r.trials.map((q,i)=>`<section><h3>Observation ${i+1}</h3>${oxygenBudgetCalculations(q).map(w=>`<article data-working="${esc(w.key)}"><strong>${esc(w.title)}</strong><p>${esc(w.formula)}</p><code>${esc(w.substitution)} = <span data-result="${w.result===null?'null':w.result}">${w.result===null?'Undefined':w.result}</span> ${esc(w.unit)}</code></article>`).join('')}</section>`).join('')}<h2>Result and conclusion</h2><p>${esc(r.conclusion)}</p><h2>Precautions and limitations</h2><ul>${oxygenBudgetLimitations.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><script id="oxygen-budget-record-inputs" type="application/json">${payload}</script></html>`;
}
