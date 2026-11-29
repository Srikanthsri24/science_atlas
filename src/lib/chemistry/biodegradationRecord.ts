import{biodegradationState,validateBiodegradation,type BiodegradationInputs}from'./biodegradation';
import{biodegradationGuide}from'./biodegradationGeometry';
export interface BiodegradationTrial extends BiodegradationInputs{guideSeconds:number|null;note:string}
export interface BiodegradationRecord{plan:string;conclusion:string;trials:BiodegradationTrial[]}
const clean=(v:unknown)=>typeof v==='string'?v.slice(0,4000):'';
const esc=(v:unknown)=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function validateBiodegradationTrial(raw:unknown):BiodegradationTrial{
 const q=validateBiodegradation(raw),r=raw as BiodegradationTrial;
 if(r.guideSeconds!==null){if(typeof r.guideSeconds!=='number')throw new TypeError('Explicit guide time or manual null required');if(JSON.stringify(q)!==JSON.stringify(biodegradationGuide(r.guideSeconds).inputs))throw new RangeError('Guide preparation does not match its recorded time');}
 return{...q,guideSeconds:r.guideSeconds,note:clean(r.note)};
}
export function validateBiodegradationRecord(raw:unknown):BiodegradationRecord{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new TypeError('Carbon investigation notebook required');
 const r=raw as BiodegradationRecord;if(!Array.isArray(r.trials)||r.trials.length>30)throw new RangeError('At most 30 paired observations');
 return{plan:clean(r.plan),conclusion:clean(r.conclusion),trials:r.trials.map(validateBiodegradationTrial)};
}
export const biodegradationHeaders=[
 ['Trial','Initial material / mg C','Days','Activity','Fragmentation / day−1','Biomass yield','Turnover / day−1','Capture factor','Blank / mg CO2 day−1','Guide seconds or manual','Observation'],
 ['Trial','Reference','k / day−1','d / day−1','Coarse / mg C','Fine / mg C','Biomass / mg C','Respired / mg C','Total / mg C','Total minus initial / mg C'],
 ['Trial','Reference','Sample CO2 / mg','Captured sample / mg','Matched blank / mg','Gross captured / mg','Uncaptured / mg','Corrected sample / mg'],
 ['Trial','Reference','Theoretical CO2 / mg','Mineralized / %','Captured-only / %','Uncorrected gross / %','Respiration / mg C day−1'],
];
const value=(n:number|null)=>n===null?'Undefined: no initial material carbon':n;
export function biodegradationRows(raw:BiodegradationTrial,index:number){
 const q=validateBiodegradationTrial(raw),s=biodegradationState(q),n=index+1;
 return[
 [[n,q.initialCarbonMg,q.days,q.activity,q.fragmentDay,q.biomassYield,q.turnoverDay,q.capture,q.blankMgDay,q.guideSeconds??'Manual',q.note]],
 s.lanes.map(r=>[n,r.label,r.kDay,r.dDay,r.coarseMgC,r.fineMgC,r.biomassMgC,r.respiredMgC,r.carbonAfterMgC,r.carbonResidualMgC]),
 s.lanes.map(r=>[n,r.label,r.co2Mg,r.netCapturedMg,r.blankMg,r.grossCapturedMg,r.uncapturedMg,r.correctedCo2Mg]),
 s.lanes.map(r=>[n,r.label,r.theoreticalCo2Mg,value(r.mineralizedPercent),value(r.apparentCapturedPercent),value(r.grossPercent),r.respirationMgCDay]),
 ];
}
export function biodegradationCalculations(raw:BiodegradationInputs){
 const q=validateBiodegradation(raw),s=biodegradationState(q);
 return s.lanes.map(r=>{
  const out:{key:string;title:string;formula:string;substitution:string;result:number|null;unit:string}[]=[];
  const add=(key:string,title:string,formula:string,substitution:string,result:number|null,unit:string)=>out.push({key,title,formula,substitution,result,unit});
  const gap=Math.abs(r.dDay-r.kDay);
  add('uptake','Effective substrate uptake rate','k = a k0',`${q.activity} * ${r.baseRateDay}`,r.kDay,'1/day');
  add('turnover','Effective biomass turnover','d = a d0',`${q.activity} * ${q.turnoverDay}`,r.dDay,'1/day');
  add('substrate','Remaining material substrate','S = C0 exp(−kt)',`${q.initialCarbonMg} * exp(-${r.kDay} * ${q.days})`,r.substrateMgC,'mg C');
  add('coarse','Coarse substrate carbon','Cc = C0 exp(−(k+f)t)',`${q.initialCarbonMg} * exp(-(${r.kDay} + ${q.fragmentDay}) * ${q.days})`,r.coarseMgC,'mg C');
  add('fine','Fine substrate carbon','Cf = C0 exp(−kt) [1−exp(−ft)]',`${q.initialCarbonMg} * exp(-${r.kDay} * ${q.days}) * (-expm1(-${q.fragmentDay} * ${q.days}))`,r.fineMgC,'mg C');
  add('consumed','Biologically consumed substrate','U = C0 [1−exp(−kt)]',`${q.initialCarbonMg} * (-expm1(-${r.kDay} * ${q.days}))`,r.consumedMgC,'mg C');
  add('gap','Absolute difference of biological rates','g = |d−k|',`${Math.max(r.dDay,r.kDay)} - ${Math.min(r.dDay,r.kDay)}`,gap,'1/day');
  add('convolution','Biomass survival convolution','J = exp(−min(k,d)t) [1−exp(−|d−k|t)]/|d−k|; J=t exp(−kt) when k=d',gap===0?`${q.days} * exp(-${r.kDay} * ${q.days})`:`exp(-${Math.min(r.kDay,r.dDay)} * ${q.days}) * (-expm1(-${gap} * ${q.days})) / ${gap}`,r.convolutionDays,'day');
  add('biomass','Carbon retained in new biomass','B = Y k C0 J; when d=0, B=YU',r.dDay===0?`${q.biomassYield} * ${r.consumedMgC}`:`${q.biomassYield} * ${r.kDay} * ${q.initialCarbonMg} * ${r.convolutionDays}`,r.biomassMgC,'mg C');
  add('respired','Respiratory carbon','R = U−B',`${r.consumedMgC} - ${r.biomassMgC}`,r.respiredMgC,'mg C');
  add('co2','Material-derived carbon dioxide','mCO2 = R × 44/12; approximate classroom molar masses',`${r.respiredMgC} * (44 / 12)`,r.co2Mg,'mg CO2');
  add('theoretical','Theoretical total carbon dioxide','ThCO2 = C0 × 44/12',`${q.initialCarbonMg} * (44 / 12)`,r.theoreticalCo2Mg,'mg CO2');
  add('net','Captured sample carbon dioxide','N = η mCO2',`${q.capture} * ${r.co2Mg}`,r.netCapturedMg,'mg CO2');
  add('blank','Matched background contribution','Z = b t',`${q.blankMgDay} * ${q.days}`,r.blankMg,'mg CO2');
  add('gross','Gross trap account','G = N+Z',`${r.netCapturedMg} + ${r.blankMg}`,r.grossCapturedMg,'mg CO2');
  add('uncaptured','Sample carbon dioxide not captured','E = (1−η)mCO2',`(1 - ${q.capture}) * ${r.co2Mg}`,r.uncapturedMg,'mg CO2');
  add('corrected','Blank and capture correction','mCO2 = (G−Z)/η = N/η; preserve the sample channel before rounded subtraction',`${r.netCapturedMg} / ${q.capture}`,r.correctedCo2Mg,'mg CO2');
  add('mineralized','Carbon mineralization percentage','100 R/C0; biomass is not respiratory CO2',q.initialCarbonMg?`100 * ${r.respiredMgC} / ${q.initialCarbonMg}`:'Undefined: no initial material carbon',r.mineralizedPercent,'%');
  add('capturedPercent','Blank-corrected but capture-uncorrected percentage','100 N/ThCO2',q.initialCarbonMg?`100 * ${r.netCapturedMg} / ${r.theoreticalCo2Mg}`:'Undefined: no initial material carbon',r.apparentCapturedPercent,'%');
  add('grossPercent','Uncorrected gross percentage','100 G/ThCO2; background can bias this above 100%',q.initialCarbonMg?`100 * ${r.grossCapturedMg} / ${r.theoreticalCo2Mg}`:'Undefined: no initial material carbon',r.grossPercent,'%');
  add('respirationRate','Instantaneous respiratory carbon rate','R′ = (1−Y)kS+dB',`(1 - ${q.biomassYield}) * ${r.kDay} * ${r.substrateMgC} + ${r.dDay} * ${r.biomassMgC}`,r.respirationMgCDay,'mg C/day');
  add('carbonTotal','Material carbon conservation','Caccounted = Cc+Cf+B+R',`${r.coarseMgC} + ${r.fineMgC} + ${r.biomassMgC} + ${r.respiredMgC}`,r.carbonAfterMgC,'mg C');
  add('residual','Carbon balance residual','ε = Caccounted−C0; floating display roundoff may remain',`${r.carbonAfterMgC} - ${q.initialCarbonMg}`,r.carbonResidualMgC,'mg C');
  add('fragmented','Fine fraction of remaining substrate','100 Cf/S = 100 [1−exp(−ft)]; not mineralization',q.initialCarbonMg?`100 * (-expm1(-${q.fragmentDay} * ${q.days}))`:'Undefined: no initial material carbon',q.initialCarbonMg?100*(-Math.expm1(-q.fragmentDay*q.days)):null,'%');
  return{reference:r.label,workings:out};
 });
}
export const biodegradationProcedure=[
 'State a prediction and choose the same initial material carbon and conditions for both illustrative references. Record carbon in mg C, not total dry material mass.',
 'Observe the paired aerated vessels and the matched background account. The fixed liquid volume is not a measure of substrate carbon or captured CO2.',
 'Advance incubation days. Record coarse carbon, fine carbon, new biomass and respiratory carbon separately. Sum all four to check material-carbon conservation.',
 'Repeat with biological activity off while allowing physical fragmentation. Test whether smaller pieces alone produce material-derived respiratory CO2 in this model.',
 'Repeat with fragmentation off and biology active. Compare mineralization with the same biological controls; this model intentionally assigns the same uptake rate to both size pools.',
 'Record gross captured CO2, the matched blank, known capture factor and uncaptured amount. Apply blank subtraction and the known capture correction; do not infer capture efficiency from blank subtraction.',
 'Calculate theoretical CO2 using 44/12 and compare mineralized, captured-only and uncorrected gross percentages. Explain why biomass is excluded from mineralization and background is excluded from the material-carbon balance.',
 'Conclude within the stated conditions and illustrative rates. These observations do not certify any real material lifetime, ready biodegradability or compostability.',
];
export const biodegradationLimitations=[
 'The two uptake constants are original illustrative reference behaviours, not measured paper/plastic rates or universal environmental lifetimes. Class placement is editorial pending official board mapping.',
 'Fixed aerobic conditions and nonlimiting oxygen/nutrients; no lag/adaptation, dissolved inorganic carbon, sorption, anaerobic products, real microbial population dynamics or trap chemistry.',
 'Physical fragmentation is explicitly independent of the biological rates here. Real size/surface effects may matter and are not inferred from this deliberately decoupled model.',
 'Carbon retained in new biomass is not CO2 mineralization. Approximate classroom molar masses C=12 and CO2=44 are used; numeric display precision is not instrument uncertainty.',
 'Capture efficiency and a perfectly matched blank are known model inputs. Real readings alone do not provide them. Very small sample signals require original-channel evaluation before rounded background subtraction.',
 'The trap gauge is a conceptual mass account, not a liquid level or gas volume. Marks encode carbon pools qualitatively, not literal particle/microorganism counts. This is not a complete OECD 301 or compostability protocol.',
];
export function biodegradationReport(raw:BiodegradationRecord){
 const r=validateBiodegradationRecord(raw),sets=r.trials.map(biodegradationRows);
 const table=(h:string[],rows:unknown[][])=>`<table><thead><tr>${h.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
 const payload=JSON.stringify(r).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CL-0131 carbon breakdown practical</title><style>body{font:16px/1.6 system-ui;max-width:1100px;margin:auto;padding:24px;color:#172238}table{border-collapse:collapse;display:block;overflow:auto;width:100%;margin:24px 0}td,th{border:1px solid #cbd5e1;padding:8px;text-align:left}p,code{overflow-wrap:anywhere}@page{size:A4 landscape;margin:12mm}@media print{body{padding:0;font-size:11px;max-width:none}table{display:table;table-layout:fixed;font-size:9px}td,th{overflow-wrap:anywhere}tr,article{break-inside:avoid}}</style><h1>Fragmentation and biological carbon conversion</h1><p>Science Atlas 360° · VisionariesAI Labs Private Limited · CL-0131</p><h2>Aim</h2><p>Compare two illustrative material-reference behaviours and distinguish physical fragmentation, biomass retention and respiratory carbon mineralization.</p><h2>Apparatus</h2><p>Paired virtual aerated vessels, CO2-free-air route, conceptual downstream CO2 mass accounts, matched background and separate material-carbon pool ledger.</p><h2>Prediction and plan</h2><p>${esc(r.plan)}</p><h2>Procedure</h2><ol>${biodegradationProcedure.map(x=>`<li>${esc(x)}</li>`).join('')}</ol><h2>Observation tables</h2>${biodegradationHeaders.map((h,i)=>table(h,sets.flatMap(row=>row[i]))).join('')}<h2>Formulas and worked substitutions</h2>${r.trials.map((q,i)=>`<section><h3>Observation ${i+1}</h3>${biodegradationCalculations(q).map(group=>`<h4>${esc(group.reference)}</h4>${group.workings.map(w=>`<article data-working="${esc(w.key)}"><strong>${esc(w.title)}</strong><p>${esc(w.formula)}</p><code>${esc(w.substitution)} = <span data-result="${w.result===null?'null':w.result}">${w.result===null?'Undefined':w.result}</span> ${esc(w.unit)}</code></article>`).join('')}`).join('')}</section>`).join('')}<h2>Result and conclusion</h2><p>${esc(r.conclusion)}</p><h2>Precautions and limitations</h2><ul>${biodegradationLimitations.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><script id="biodegradation-record-inputs" type="application/json">${payload}</script></html>`;
}
