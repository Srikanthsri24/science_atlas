import{oilCleanupState,validateOilCleanup,type OilCleanupInputs}from './oilCleanup';
import{oilCleanupGuide,oilCleanupGeometry}from './oilCleanupGeometry';
export interface OilCleanupTrial extends OilCleanupInputs{guideSeconds:number|null;preTilt:number;note:string}
export interface OilCleanupRecord{plan:string;conclusion:string;trials:OilCleanupTrial[]}
const clean=(v:unknown)=>typeof v==='string'?v.slice(0,4000):'';
const esc=(v:unknown)=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function validateOilCleanupTrial(raw:unknown):OilCleanupTrial{
 const q=validateOilCleanup(raw),r=raw as OilCleanupTrial;
 oilCleanupGeometry(q,false,0,r.preTilt);
 if(typeof r.preTilt!=='number')throw new TypeError('Explicit preparatory tilt required');
 if(r.guideSeconds!==null){
  if(typeof r.guideSeconds!=='number')throw new TypeError('Guide seconds or manual null required');
  const guide=oilCleanupGuide(r.guideSeconds);
  if(JSON.stringify(q)!==JSON.stringify(guide.inputs)||r.preTilt!==guide.preTilt)throw new RangeError('Guide observation does not match its recorded time');
 }
 return{...q,guideSeconds:r.guideSeconds,preTilt:r.preTilt,note:clean(r.note)};
}
export function validateOilCleanupRecord(raw:unknown):OilCleanupRecord{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new TypeError('Oil cleanup notebook required');
 const r=raw as OilCleanupRecord;if(!Array.isArray(r.trials)||r.trials.length>30)throw new RangeError('At most30 observations');
 return{plan:clean(r.plan),conclusion:clean(r.conclusion),trials:r.trials.map(validateOilCleanupTrial)};
}
const available=(v:number|null,why:string)=>v===null?`Undefined: ${why}`:v;
export const oilCleanupHeaders=[
 ['Trial','Water / mL','Oil / mL','Dry material / g','Capacity / g g−1','Rate / min−1','Contact / min','Water film / mL g−1','Pickup fraction','Requested pour / mL','Preparatory tilt fraction','Guide seconds or manual','Observation'],
 ['Trial','Initial oil / g','Surface capacity / g','Endpoint oil / g','Retained oil / g','Free oil / g','Recovered dry / g','Immersed dry / g','Recovered oil / g','Immersed oil / g','Recovered water film / mL','Wet balance / g','Apparent gain / g','Film-corrected oil gain / g'],
 ['Trial','Available free liquid / mL','Actual pour / mL','Unfilled request / mL','Donor oil / mL','Donor water / mL','Receiver oil / mL','Receiver water / mL','Receiver oil volume / %','Surface-recovered oil / %','Total recovered oil / %'],
 ['Trial','Oil accounted / g','Oil residual / g','Water accounted / mL','Water residual / mL','Dry material accounted / g','Dry residual / g','Beaker tilt / degrees'],
];
export function oilCleanupRows(raw:OilCleanupTrial,index:number){
 const q=validateOilCleanupTrial(raw),s=oilCleanupState(q),n=index+1,g=oilCleanupGeometry(q,false,0,q.preTilt);
 return[
 [[n,q.waterMl,q.oilMl,q.sorbentG,q.capacityGG,q.rateMin,q.minutes,q.filmMlG,q.pickup,q.pourMl,q.preTilt,q.guideSeconds??'Manual',q.note]],
 [[n,s.initialOilG,s.capacityOilG,s.endpointOilG,s.retainedOilG,s.freeOilG,s.recoveredDryG,s.immersedDryG,s.recoveredOilG,s.immersedOilG,s.recoveredWaterMl,available(s.balanceWetG,'recover material fully'),available(s.apparentOilGainG,'recover material fully'),available(s.correctedOilGainG,'recover material fully')]],
 [[n,s.availableMl,s.actualPourMl,s.unfilledRequestMl,s.donorOilMl,s.donorWaterMl,s.receiverOilMl,s.receiverWaterMl,available(s.oilReceiverPercent,'empty receiver'),available(s.surfaceRecoveredPercent,'no initial oil'),available(s.totalRecoveredPercent,'no initial oil')]],
 [[n,s.oilAfterG,s.oilResidualG,s.waterAfterMl,s.waterResidualMl,s.dryAfterG,s.dryResidualG,g.donor.angle*180/Math.PI]],
 ];
}
export function oilCleanupCalculations(raw:OilCleanupInputs){
 const q=validateOilCleanup(raw),s=oilCleanupState(q),out:{key:string;title:string;formula:string;substitution:string;result:number|null;unit:string}[]=[];
 const add=(key:string,title:string,formula:string,substitution:string,result:number|null,unit:string)=>out.push({key,title,formula,substitution,result,unit});
 add('initialOil','Initial oil mass','O0 = density × initial oil volume',`0.85 * ${q.oilMl}`,s.initialOilG,'g');
 add('capacity','Selected surface capacity','S = dry mass × capacity per gram',`${q.sorbentG} * ${q.capacityGG}`,s.capacityOilG,'g');
 add('endpoint','Finite reference endpoint','Aeq = min(O0,S)',`min(${s.initialOilG}, ${s.capacityOilG})`,s.endpointOilG,'g');
 add('approach','Endpoint approach fraction','u = 1−exp(−kt)',`-expm1(-${q.rateMin} * ${q.minutes})`,s.approach,'1');
 add('survival','Complementary approach factor','v = exp(−kt)',`exp(-${q.rateMin} * ${q.minutes})`,s.survival,'1');
 add('retainedOil','Oil retained on all material','A = Aeq u',`${s.endpointOilG} * ${s.approach}`,s.retainedOilG,'g');
 add('freeOil','Free oil mass','F = (O0−Aeq)+Aeq v',`(${s.initialOilG} - ${s.endpointOilG}) + ${s.endpointOilG} * ${s.survival}`,s.freeOilG,'g');
 add('freeOilVolume','Free oil volume','Vo = F / density',`${s.freeOilG} / 0.85`,s.freeOilMl,'mL');
 add('recoveredDry','Recovered dry material','mr = m p',`${q.sorbentG} * ${q.pickup}`,s.recoveredDryG,'g');
 add('immersedDry','Dry material still immersed','mi = m(1−p)',`${q.sorbentG} * (1 - ${q.pickup})`,s.immersedDryG,'g');
 add('recoveredOil','Oil on recovered material','Ar = A p',`${s.retainedOilG} * ${q.pickup}`,s.recoveredOilG,'g');
 add('immersedOil','Oil on immersed material','Ai = A(1−p)',`${s.retainedOilG} * (1 - ${q.pickup})`,s.immersedOilG,'g');
 add('film','Carried water film','Wfilm = m film p',`${q.sorbentG} * ${q.filmMlG} * ${q.pickup}`,s.recoveredWaterMl,'mL');
 add('freeWater','Free water remaining after material recovery','Wfree = W0−Wfilm',`${q.waterMl} - ${s.recoveredWaterMl}`,s.freeWaterMl,'mL');
 add('available','Available free liquid','Vfree = Wfree+Vo',`${s.freeWaterMl} + ${s.freeOilMl}`,s.availableMl,'mL');
 add('actualPour','Actual top-decanted volume','P = min(request,Vfree)',`min(${q.pourMl}, ${s.availableMl})`,s.actualPourMl,'mL');
 add('unfilled','Unfilled request','U = request−P',`${q.pourMl} - ${s.actualPourMl}`,s.unfilledRequestMl,'mL');
 add('receiverOil','Oil collected first','Or = min(P,Vo); complete pour transfers exact free oil stock',q.pourMl>=s.availableMl?`${s.freeOilMl}`:`min(${s.actualPourMl}, ${s.freeOilMl})`,s.receiverOilMl,'mL');
 add('receiverWater','Water carryover after oil endpoint','Wr = max(0,P−Vo); complete pour transfers exact free water stock',q.pourMl>=s.availableMl?`${s.freeWaterMl}`:`max(0, ${s.actualPourMl} - ${s.freeOilMl})`,s.receiverWaterMl,'mL');
 add('donorOil','Free oil left in donor','Od = Vo−Or',`${s.freeOilMl} - ${s.receiverOilMl}`,s.donorOilMl,'mL');
 add('donorWater','Water left in donor','Wd = Wfree−Wr',`${s.freeWaterMl} - ${s.receiverWaterMl}`,s.donorWaterMl,'mL');
 add('receiverOilMass','Receiver oil mass','Mr = density Or',`0.85 * ${s.receiverOilMl}`,s.receiverOilG,'g');
 add('donorOilMass','Donor free oil mass','Md = density Od',`0.85 * ${s.donorOilMl}`,s.donorFreeOilG,'g');
 add('wetMass','Wet balance after complete recovery','Mwet = m+Ar+Wfilm × water density',q.pickup===1?`${q.sorbentG} + ${s.recoveredOilG} + ${s.recoveredWaterMl} * 1`:'Undefined: complete material recovery required',s.balanceWetG,'g');
 add('apparentGain','Uncorrected mass gain','Gapp = Mwet−m',s.balanceWetG===null?'Undefined: complete material recovery required':`${s.balanceWetG} - ${q.sorbentG}`,s.apparentOilGainG,'g');
 add('correctedGain','Water-film-corrected oil gain','Gcorrected = Mwet−m−Wfilm × water density = Ar; result uses conserved stock to avoid cancellation',s.balanceWetG===null?'Undefined: complete material recovery required':`${s.balanceWetG} - ${q.sorbentG} - ${s.recoveredWaterMl} * 1`,s.correctedOilGainG,'g');
 add('oilFraction','Receiver oil volume fraction','x = 100 Or/P',s.actualPourMl?`100 * ${s.receiverOilMl} / ${s.actualPourMl}`:'Undefined: empty receiver',s.oilReceiverPercent,'%');
 add('totalRecovered','Total oil collected outside donor','R = Ar+Mr',`${s.recoveredOilG} + ${s.receiverOilG}`,s.totalRecoveredOilG,'g');
 add('surfacePercent','Initial oil recovered on material','Ps = 100 Ar/O0',s.initialOilG?`100 * ${s.recoveredOilG} / ${s.initialOilG}`:'Undefined: no initial oil',s.surfaceRecoveredPercent,'%');
 add('totalPercent','Initial oil recovered by both methods','Pt = 100 R/O0',s.initialOilG?`100 * ${s.totalRecoveredOilG} / ${s.initialOilG}`:'Undefined: no initial oil',s.totalRecoveredPercent,'%');
 add('oilBalance','Oil inventory closure','Oafter = Ar+Ai+Mr+Md',`${s.recoveredOilG} + ${s.immersedOilG} + ${s.receiverOilG} + ${s.donorFreeOilG}`,s.oilAfterG,'g');
 add('oilResidual','Oil balance residual','εo = Oafter−O0',`${s.oilAfterG} - ${s.initialOilG}`,s.oilResidualG,'g');
 add('waterBalance','Water inventory closure','Wafter = Wfilm+Wr+Wd',`${s.recoveredWaterMl} + ${s.receiverWaterMl} + ${s.donorWaterMl}`,s.waterAfterMl,'mL');
 add('waterResidual','Water balance residual','εw = Wafter−W0',`${s.waterAfterMl} - ${q.waterMl}`,s.waterResidualMl,'mL');
 add('dryBalance','Dry material inventory closure','mafter = mr+mi',`${s.recoveredDryG} + ${s.immersedDryG}`,s.dryAfterG,'g');
 add('dryResidual','Dry material balance residual','εm = mafter−m',`${s.dryAfterG} - ${q.sorbentG}`,s.dryResidualG,'g');
 return out;
}
export const oilCleanupProcedure=[
 'Write the aim and predict how selected material dose and contact time affect oil retention. Record initial water/oil volumes, dry material mass, reference capacity/rate and carried-water-film coefficient with units.',
 'Start a fresh preparation at zero contact, pickup and pour. Calculate initial oil mass and finite surface capacity. Observe oil above water and the reference surface material without confusing surface retention with bulk swelling.',
 'Advance contact while keeping preparation fixed. Record retained oil and free oil separately. Oil attached to material has not been chemically destroyed.',
 'Recover the material fully before tilting. Save observations during pickup if useful, but weigh only after pickup=1. Record recovered oil, dry material and carried water as separate accounts.',
 'Calculate wet mass, apparent wet-minus-dry gain and the film-corrected oil gain. Compare a no-oil control: carried water can produce apparent gain even when recovered oil is zero.',
 'Tilt until the upper free surface meets the low rim, without transferring liquid during preparatory tilt. Pour a selected volume into the receiver. Oil is collected first in this ideal top-decantation model.',
 'Record the oil-only endpoint, then a controlled over-pour. Note water settling beneath oil in the receiver. Calculate the receiver oil volume fraction and separate oil/water/dry-material balance residuals.',
 'Repeat with no material and/or changed dose under matched initial conditions. Write a result and conclusion using recorded comparisons, distinguishing oil collection, water carryover and chemical destruction. Do not infer water safety.',
];
export const oilCleanupLimitations=[
 'Selected original finite-capacity surface retention and exponential approach; not calibrated performance of a named oil or sorbent. No bulk absorption/swelling is claimed.',
 'Fixed illustrative densities: oil0.85g/mL,water1g/mL. No emulsions, entrainment, dissolved oil, desorption, evaporation or oil destruction.',
 'Ideal top pouring after complete material recovery collects oil before water. A separating funnel with bottom withdrawal would have a different drainage order.',
 'Wet mass includes carried water. Film correction is model-known; an actual unknown water contribution cannot be inferred from two weighings alone.',
 'Quasi-static cylindrical free surfaces conserve liquid volume but omit material/film displacement and meniscus. Stream markers and material coating are qualitative; timing is staged and does not predict real flow rate.',
 'Floating precision is not instrument uncertainty. Internal functional review does not establish official board mapping, independent human expert certification or safe drinking water.',
];
export function oilCleanupReport(raw:OilCleanupRecord){
 const r=validateOilCleanupRecord(raw),sets=r.trials.map(oilCleanupRows),payload=JSON.stringify(r).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
 const table=(headers:string[],rows:unknown[][])=>`<table><thead><tr>${headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CL-0133 oil cleanup practical</title><style>body{font:16px/1.6 system-ui;max-width:1200px;margin:auto;padding:24px;color:#172238}table{display:block;overflow:auto;border-collapse:collapse;width:100%;margin:24px 0}td,th{border:1px solid #cbd5e1;padding:8px;text-align:left}p,code{overflow-wrap:anywhere}@page{size:A4 landscape;margin:12mm}@media print{body{padding:0;font-size:11px;max-width:none}table{display:table;table-layout:fixed;font-size:9px}td,th{overflow-wrap:anywhere}tr,article{break-inside:avoid}}</style><h1>Compare oil cleanup by adsorption and decantation</h1><p>Science Atlas360° · VisionariesAI Labs Private Limited · CL-0133</p><h2>Aim</h2><p>Compare selected surface oil retention and ideal top decantation; quantify water-film bias, receiver composition and independent oil/water/material inventories.</p><h2>Apparatus</h2><p>Virtual cylindrical contact beaker on controlled tilt cradle, surface-retaining reference material, recovery tool, dry/wet balance and separate oil/water receiver.</p><h2>Prediction and plan</h2><p>${esc(r.plan)}</p><h2>Procedure</h2><ol>${oilCleanupProcedure.map(v=>`<li>${esc(v)}</li>`).join('')}</ol><h2>Observation tables</h2>${oilCleanupHeaders.map((headers,i)=>table(headers,sets.flatMap(v=>v[i]))).join('')}<h2>Formulas and worked substitutions</h2>${r.trials.map((q,i)=>`<section><h3>Observation ${i+1}</h3>${oilCleanupCalculations(q).map(w=>`<article data-working="${esc(w.key)}"><strong>${esc(w.title)}</strong><p>${esc(w.formula)}</p><code>${esc(w.substitution)} = <span data-result="${w.result===null?'null':w.result}">${w.result===null?'Undefined':w.result}</span> ${esc(w.unit)}</code></article>`).join('')}</section>`).join('')}<h2>Result and conclusion</h2><p>${esc(r.conclusion)}</p><h2>Precautions and limitations</h2><ul>${oilCleanupLimitations.map(v=>`<li>${esc(v)}</li>`).join('')}</ul><script id="oil-cleanup-record-inputs" type="application/json">${payload}</script></html>`;
}
