import{carbonAdsorptionState,validateCarbonAdsorption,type CarbonAdsorptionInputs}from'./carbonAdsorption';
import{carbonAdsorptionGuide}from'./carbonAdsorptionGeometry';
export interface CarbonAdsorptionTrial extends CarbonAdsorptionInputs{guideSeconds:number|null;note:string}
export interface CarbonAdsorptionRecord{plan:string;conclusion:string;trials:CarbonAdsorptionTrial[]}
const clean=(v:unknown)=>typeof v==='string'?v.slice(0,4000):'';
const esc=(v:unknown)=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function validateCarbonAdsorptionTrial(raw:unknown):CarbonAdsorptionTrial{
 const q=validateCarbonAdsorption(raw),r=raw as CarbonAdsorptionTrial;
 if(r.guideSeconds!==null){if(typeof r.guideSeconds!=='number')throw new TypeError('Explicit guide time or manual null required');if(JSON.stringify(q)!==JSON.stringify(carbonAdsorptionGuide(r.guideSeconds).inputs))throw new RangeError('Guide preparation does not match its recorded time');}
 return{...q,guideSeconds:r.guideSeconds,note:clean(r.note)};
}
export function validateCarbonAdsorptionRecord(raw:unknown):CarbonAdsorptionRecord{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new TypeError('Adsorption notebook required');
 const r=raw as CarbonAdsorptionRecord;if(!Array.isArray(r.trials)||r.trials.length>30)throw new RangeError('At most 30 observations');
 return{plan:clean(r.plan),conclusion:clean(r.conclusion),trials:r.trials.map(validateCarbonAdsorptionTrial)};
}
export const carbonAdsorptionHeaders=[
 ['Trial','Volume / mL','Initial dye / mg L−1','Carbon / g','Capacity / mg g−1','Affinity / L mg−1','Rate / min−1','Contact / min','Transfer fraction','Guide seconds or manual','Observation'],
 ['Trial','Initial dye / mg','Site capacity / mg','Equilibrium / mg L−1','Equilibrium on carbon / mg','Equilibrium dissolved / mg','Current on carbon / mg','Current dissolved / mg','Current / mg L−1','Loading / mg g−1','Occupied site fraction','Adsorbed / %'],
 ['Trial','Donor / mL','Receiver / mL','Donor carbon / g','Filter carbon / g','Donor dissolved dye / mg','Receiver dissolved dye / mg','Donor adsorbed dye / mg','Filter adsorbed dye / mg','Total dye / mg','Total minus initial / mg'],
 ['Trial','Clear filtrate / mg L−1','Illustrative absorbance','Illustrative transmission / %'],
];
const unavailable=(n:number|null,why:string)=>n===null?`Undefined: ${why}`:n;
export function carbonAdsorptionRows(raw:CarbonAdsorptionTrial,index:number){
 const q=validateCarbonAdsorptionTrial(raw),s=carbonAdsorptionState(q),n=index+1;
 return[
 [[n,q.volumeMl,q.initialMgL,q.carbonG,q.capacityMgG,q.affinityLMg,q.rateMin,q.minutes,q.transfer,q.guideSeconds??'Manual',q.note]],
 [[n,s.initialDyeMg,s.siteCapacityMg,s.equilibriumMgL,s.equilibriumAdsorbedMg,s.equilibriumDissolvedMg,s.adsorbedMg,s.dissolvedMg,s.concentrationMgL,unavailable(s.loadingMgG,'no carbon'),unavailable(s.occupiedFraction,'no site capacity'),unavailable(s.removalPercent,'no initial dye')]],
 [[n,s.donorMl,s.receiverMl,s.donorCarbonG,s.filterCarbonG,s.donorDissolvedMg,s.receiverDissolvedMg,s.donorAdsorbedMg,s.filterAdsorbedMg,s.dyeAfterMg,s.dyeResidualMg]],
 [[n,unavailable(s.filtrateMgL,'no clear filtrate'),unavailable(s.absorbance,'no clear filtrate'),unavailable(s.transmissionPercent,'no clear filtrate')]],
 ];
}
export function carbonAdsorptionCalculations(raw:CarbonAdsorptionInputs){
 const q=validateCarbonAdsorption(raw),s=carbonAdsorptionState(q),out:{key:string;title:string;formula:string;substitution:string;result:number|null;unit:string}[]=[];
 const add=(key:string,title:string,formula:string,substitution:string,result:number|null,unit:string)=>out.push({key,title,formula,substitution,result,unit});
 add('volume','Liquid volume in litres','V = volume / 1000',`${q.volumeMl} / 1000`,s.volumeL,'L');
 add('initial','Initial dye inventory','M0 = C0 V',`${q.initialMgL} * ${s.volumeL}`,s.initialDyeMg,'mg');
 add('capacity','Finite site capacity','S = m qmax',`${q.carbonG} * ${q.capacityMgG}`,s.siteCapacityMg,'mg');
 add('quadraticA','Equilibrium quadratic coefficient a','a = V K',`${s.volumeL} * ${q.affinityLMg}`,s.quadraticA,'L2/mg');
 add('quadraticB','Equilibrium quadratic coefficient b','b = V + K(S−M0)',`${s.volumeL} + ${q.affinityLMg} * (${s.siteCapacityMg} - ${s.initialDyeMg})`,s.quadraticB,'L');
 add('discriminant','Positive-root discriminant','Δ = b² + 4aM0',`${s.quadraticB} * ${s.quadraticB} + 4 * ${s.quadraticA} * ${s.initialDyeMg}`,s.discriminant,'L2');
 const ce=s.initialDyeMg===0?'0':q.affinityLMg===0||s.siteCapacityMg===0?`${q.initialMgL}`:s.quadraticB>=0?`2 * ${s.initialDyeMg} / (${s.quadraticB} + sqrt(${s.discriminant}))`:`(sqrt(${s.discriminant}) - (${s.quadraticB})) / (2 * ${s.quadraticA})`;
 add('equilibrium','Finite-batch equilibrium concentration','aCe²+bCe−M0=0; stable positive root; Ce=C0 without capacity or affinity',ce,s.equilibriumMgL,'mg/L');
 add('equilibriumAdsorbed','Equilibrium dye retained on carbon','Qeq = S K Ce/(1+KCe)',`${s.siteCapacityMg} * ${q.affinityLMg} * ${s.equilibriumMgL} / (1 + ${q.affinityLMg} * ${s.equilibriumMgL})`,s.equilibriumAdsorbedMg,'mg');
 add('equilibriumDissolved','Equilibrium dissolved dye','Deq = V Ce',`${s.volumeL} * ${s.equilibriumMgL}`,s.equilibriumDissolvedMg,'mg');
 add('approach','Fraction of reference endpoint approached','u = 1−exp(−kt)',`-expm1(-${q.rateMin} * ${q.minutes})`,s.approach,'1');
 add('survival','Complementary reference approach factor','v = exp(−kt)',`exp(-${q.rateMin} * ${q.minutes})`,s.survival,'1');
 add('adsorbed','Current carbon-retained dye','A = Qeq [1−exp(−kt)]',`${s.equilibriumAdsorbedMg} * ${s.approach}`,s.adsorbedMg,'mg');
 add('dissolved','Current dissolved dye','D = Deq + Qeq exp(−kt); D=M0 when contact or rate is zero',q.minutes===0||q.rateMin===0?`${s.initialDyeMg}`:`${s.equilibriumDissolvedMg} + ${s.equilibriumAdsorbedMg} * ${s.survival}`,s.dissolvedMg,'mg');
 add('concentration','Dissolved dye concentration','C = D/V',`${s.dissolvedMg} / ${s.volumeL}`,s.concentrationMgL,'mg/L');
 add('donorVolume','Liquid remaining in contact vessel','Vdonor = V0(1−f)',`${q.volumeMl} * (1 - ${q.transfer})`,s.donorMl,'mL');
 add('receiverVolume','Clear receiver liquid','Vreceiver = V0 f',`${q.volumeMl} * ${q.transfer}`,s.receiverMl,'mL');
 add('donorDissolved','Dissolved dye remaining in donor','Ddonor = D(1−f)',`${s.dissolvedMg} * (1 - ${q.transfer})`,s.donorDissolvedMg,'mg');
 add('receiverDissolved','Dissolved dye in clear filtrate','Dreceiver = D f',`${s.dissolvedMg} * ${q.transfer}`,s.receiverDissolvedMg,'mg');
 add('donorCarbon','Carbon remaining in donor','mdonor = m(1−f)',`${q.carbonG} * (1 - ${q.transfer})`,s.donorCarbonG,'g');
 add('filterCarbon','Carbon retained by ideal filter','mfilter = m f',`${q.carbonG} * ${q.transfer}`,s.filterCarbonG,'g');
 add('donorAdsorbed','Adsorbed dye still in donor','Adonor = A(1−f)',`${s.adsorbedMg} * (1 - ${q.transfer})`,s.donorAdsorbedMg,'mg');
 add('filterAdsorbed','Adsorbed dye retained with filtered carbon','Afilter = A f',`${s.adsorbedMg} * ${q.transfer}`,s.filterAdsorbedMg,'mg');
 add('total','Dye inventory after ideal separation','Mafter = Ddonor+Dreceiver+Adonor+Afilter',`${s.donorDissolvedMg} + ${s.receiverDissolvedMg} + ${s.donorAdsorbedMg} + ${s.filterAdsorbedMg}`,s.dyeAfterMg,'mg');
 add('residual','Dye balance residual','ε = Mafter−M0; floating roundoff may remain',`${s.dyeAfterMg} - ${s.initialDyeMg}`,s.dyeResidualMg,'mg');
 add('loading','Current loading per gram of carbon','q = A/m',q.carbonG?`${s.adsorbedMg} / ${q.carbonG}`:'Undefined: no carbon',s.loadingMgG,'mg/g');
 add('coverage','Mean reference site coverage','θ = A/S',s.siteCapacityMg?`${s.adsorbedMg} / ${s.siteCapacityMg}`:'Undefined: no site capacity',s.occupiedFraction,'1');
 add('removal','Fraction of initial dye adsorbed','P = 100 A/M0; adsorbed dye is retained, not destroyed',s.initialDyeMg?`100 * ${s.adsorbedMg} / ${s.initialDyeMg}`:'Undefined: no initial dye',s.removalPercent,'%');
 add('filtrate','Clear-filtrate concentration','Cf = Dreceiver/Vreceiver = D/V for nonzero clear filtrate',q.transfer?`${s.dissolvedMg} / ${s.volumeL}`:'Undefined: no clear filtrate',s.filtrateMgL,'mg/L');
 add('absorbance','Illustrative dissolved-phase absorbance','Aopt = α l Cf; selected α=.015 L/(mg cm), l=1 cm',s.filtrateMgL===null?'Undefined: no clear filtrate':`0.015 * 1 * ${s.filtrateMgL}`,s.absorbance,'1');
 add('transmission','Illustrative dissolved-phase transmission','T = 100 × 10^(−Aopt)',s.absorbance===null?'Undefined: no clear filtrate':`100 * pow(10, -${s.absorbance})`,s.transmissionPercent,'%');
 return out;
}
export const carbonAdsorptionProcedure=[
 'Predict how carbon dose and contact time will affect dissolved dye. Record liquid volume, initial dye concentration, carbon mass and all selected reference parameters.',
 'Begin with zero contact time and zero transferred fraction. Calculate initial dye inventory and finite site capacity; inspect the stirred contact vessel and mean-site model.',
 'Advance contact time. Record dissolved and carbon-retained dye separately. Compare the current state with the finite-batch equilibrium, rather than assuming all dye must disappear.',
 'Freeze the selected contact snapshot before filtration. Advance the ideal transfer fraction and record remaining donor liquid/carbon/dye, clear receiver liquid/dye, and carbon plus adsorbed dye retained on the filter.',
 'Check liquid, carbon and dye inventories separately. The filter retains the solid carbon; it does not remove dissolved dye by itself in this selected ideal model.',
 'Read the optical model only when clear filtrate exists. Apply the selected optical coefficient and path length; state that these are illustrative values rather than actual dye calibration.',
 'Repeat with no carbon and with a larger carbon dose under otherwise matched conditions. Write a conclusion separating adsorption, filtration and dye destruction; colour removal does not prove drinking-water safety.',
];
export const carbonAdsorptionLimitations=[
 'Original illustrative independent-site equilibrium and prescribed exponential approach, not measured activated-carbon/dye performance, pore diffusion or universal kinetics.',
 'Fixed conditions without competition, speciation/pH, temperature effects, chemical/biological destruction or regeneration. The adsorbed dye remains an inventory on carbon.',
 'Separation transfers a fixed final-contact snapshot with ideal complete solid retention, no further adsorption, no filter holdup, no liquid loss and no particle leakage into the receiver.',
 'Optical coefficient .015 L/(mg cm) and 1 cm path are illustrative. No clear-filtrate reading before liquid is collected. A clear or less-coloured sample is not certified safe to drink.',
 'Liquid height uses actual liquid volume and a selected cylindrical radius, ignoring carbon displacement. Granule/pile and site marks are qualitative inventory encodings, not bulk-density calibration, molecular counts or microscopic footage.',
 'Floating display precision is not instrument uncertainty. Official class/board mapping and independent human expert certification remain separate from internal functional review.',
];
export function carbonAdsorptionReport(raw:CarbonAdsorptionRecord){
 const r=validateCarbonAdsorptionRecord(raw),sets=r.trials.map(carbonAdsorptionRows);
 const table=(h:string[],rows:unknown[][])=>`<table><thead><tr>${h.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
 const payload=JSON.stringify(r).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CL-0132 adsorption practical</title><style>body{font:16px/1.6 system-ui;max-width:1100px;margin:auto;padding:24px;color:#172238}table{border-collapse:collapse;display:block;overflow:auto;width:100%;margin:24px 0}td,th{border:1px solid #cbd5e1;padding:8px;text-align:left}p,code{overflow-wrap:anywhere}@page{size:A4 landscape;margin:12mm}@media print{body{padding:0;font-size:11px;max-width:none}table{display:table;table-layout:fixed;font-size:9px}td,th{overflow-wrap:anywhere}tr,article{break-inside:avoid}}</style><h1>Adsorption by an activated-carbon reference</h1><p>Science Atlas 360° · VisionariesAI Labs Private Limited · CL-0132</p><h2>Aim</h2><p>Investigate finite-batch dye adsorption, distinguish dissolved and carbon-retained dye, and follow a conserved inventory through ideal solid/liquid separation.</p><h2>Apparatus</h2><p>Virtual cylindrical contact vessel, supported stirrer, metered pump, carbon-retaining filter, clear receiver, mean-site model and illustrative dissolved-phase optical readout.</p><h2>Prediction and plan</h2><p>${esc(r.plan)}</p><h2>Procedure</h2><ol>${carbonAdsorptionProcedure.map(x=>`<li>${esc(x)}</li>`).join('')}</ol><h2>Observation tables</h2>${carbonAdsorptionHeaders.map((h,i)=>table(h,sets.flatMap(row=>row[i]))).join('')}<h2>Formulas and worked substitutions</h2>${r.trials.map((q,i)=>`<section><h3>Observation ${i+1}</h3>${carbonAdsorptionCalculations(q).map(w=>`<article data-working="${esc(w.key)}"><strong>${esc(w.title)}</strong><p>${esc(w.formula)}</p><code>${esc(w.substitution)} = <span data-result="${w.result===null?'null':w.result}">${w.result===null?'Undefined':w.result}</span> ${esc(w.unit)}</code></article>`).join('')}</section>`).join('')}<h2>Result and conclusion</h2><p>${esc(r.conclusion)}</p><h2>Precautions and limitations</h2><ul>${carbonAdsorptionLimitations.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><script id="carbon-adsorption-record-inputs" type="application/json">${payload}</script></html>`;
}
