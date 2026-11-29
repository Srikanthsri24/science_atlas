import {fixedMassRatioState,validateFixedMassRatio,fixedRatioConstants as K,type FixedMassRatioInputs} from './fixedMassRatio';
export interface FixedRatioTrial extends FixedMassRatioInputs {note:string;guideSeconds:number|null;sequenceSeconds:number|null}
export interface FixedRatioRecord {version:1;plan:string;conclusion:string;trials:FixedRatioTrial[]}
export const emptyFixedRatioRecord=():FixedRatioRecord=>({version:1,plan:'Compare two different masses of pure CuO. Complete both reductions, record cooled masses, and test whether the Cu:O mass ratios agree within the readout-grid bounds. Repeat with incomplete reduction as a diagnostic control.',conclusion:'',trials:[]});
export function validateFixedRatioRecord(raw:unknown):FixedRatioRecord {
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Invalid combining-mass record');
 const r=raw as FixedRatioRecord;
 if(r.version!==1||typeof r.plan!=='string'||r.plan.length>4000||typeof r.conclusion!=='string'||r.conclusion.length>4000||!Array.isArray(r.trials)||r.trials.length>30)throw Error('Invalid practical fields');
 return {version:1,plan:r.plan,conclusion:r.conclusion,trials:r.trials.map(t=>{
 const q=validateFixedMassRatio(t);
 if(typeof t.note!=='string'||t.note.length>4000)throw Error('Invalid observation note');
 for(const [k,max] of [['guideSeconds',180],['sequenceSeconds',120]] as const)if(t[k]!==null&&(typeof t[k]!=='number'||!Number.isFinite(t[k])||t[k]!<0||t[k]!>max))throw Error('Invalid observation clock');
 return {...q,note:t.note,guideSeconds:t.guideSeconds,sequenceSeconds:t.sequenceSeconds};
 })};
}
export const fixedRatioProcedure=[
 'Write a prediction: different masses of the same pure stoichiometric compound should give the same elemental mass ratio after complete reduction.',
 'Choose initial CuO masses, B conversion, capture fraction and readout grid. Record boat tare and both initial cooled gross readings before moving the boats.',
 'Follow the virtual heating and reduction sequence. During transfer or cooling, record calculated inventories as model values; do not copy a predicted endpoint into an observed-mass column.',
 'Wait until the final cooled weighing stage at 195 physical seconds. Record both gross readings. Subtract the 10 g boat tare to obtain residue; subtract final from initial gross reading to obtain oxygen loss.',
 'For a complete pure reference only, interpret residue as copper and divide residue mass by oxygen loss. For incomplete B, label the residue Cu + CuO and reject a Cu-only composition inference.',
 'Compare ratios with correlated readout-grid bounds. A shared final reading affects both numerator and denominator; a grid bound is not calibrated instrument accuracy.',
 'Compare collected water with oxygen loss using 15.999/18.015. Account for supplied hydrogen and capture fraction. An empty sample, unresolved loss or zero capture cannot support the corresponding division.',
 'Conclude using the recorded evidence, identify incomplete reduction or collection, and state the imposed-stage and pure-reference assumptions. This is a virtual investigation, not a hydrogen-handling procedure.'
];
export function fixedRatioCalculations(raw:FixedMassRatioInputs){
 const s=fixedMassRatioState(raw),q=s.inputs;
 const w:{sample:string;key:string;formula:string;substitution:string;result:number|null;unit:string}[]=[];
 for(const a of s.samples){
 const add=(key:string,formula:string,substitution:string,result:number|null,unit:string)=>w.push({sample:a.id,key,formula,substitution,result,unit});
 add('Initial cooled gross inventory','m₀,gross = mtare+m₀',`${K.boatTareG} g + ${a.initialMassG} g`,a.initialGrossG,'g');
 add('Initial readout index','i₀ = floor(m₀,gross/g + 1/2)',`floor((${K.boatTareG}+${a.initialMassG})/${q.gridG} + 1/2); exact decimal-rational evaluation`,a.initialIndex,'1');
 add('Initial quantized readout','m₀,read = i₀ g',`${a.initialIndex} × ${q.gridG} g`,a.initialReadG,'g');
 add('Predicted cooled endpoint residue','mres,pred = m₀[1−fend M(O)/M(CuO)]',`${a.initialMassG} g × [1−${a.targetCompletion} × ${K.O}/${K.cuoGmol}]`,a.predictedFinalResidueG,'g');
 add('Predicted final readout index','if,pred = floor((mtare+mres,pred)/g + 1/2)',`floor((${K.boatTareG}+${a.initialMassG} × (1−${a.targetCompletion} × ${K.O}/${K.cuoGmol}))/${q.gridG} + 1/2); exact decimal-rational evaluation`,a.predictedFinalIndex,'1');
 add('Predicted final quantized readout','mf,pred,read = if,pred g',`${a.predictedFinalIndex} × ${q.gridG} g; prediction until cooled weighing`,a.predictedFinalReadG,'g');
 add('Current trap readout index','itrap = floor((mtrap,tare+mcollected)/g + 1/2)',`floor((${K.trapTareG}+${q.captureFraction} × ${a.initialMassG}/${K.cuoGmol} × ${a.targetCompletion} × max(0,min(1,(${q.seconds}−47)/80)) × ${K.waterGmol})/${q.gridG} + 1/2); exact decimal-rational evaluation`,a.trapIndex,'1');
 add('Current trap quantized readout','mtrap,read = itrap g',`${a.trapIndex} × ${q.gridG} g; current model readout`,a.trapReadG,'g');
 add('Initial oxide amount','n₀ = m₀/M(CuO)',`${a.initialMassG} g / ${K.cuoGmol} g mol⁻¹`,a.initialOxideMol,'mol');
 add('Current reaction extent','ξ = n₀ f',`${a.initialOxideMol} mol × ${a.reductionFraction}`,a.extentMol,'mol');
 add('Current copper inventory','mCu = ξ M(Cu)',`${a.extentMol} mol × ${K.Cu} g mol⁻¹`,a.copperG,'g');
 add('Current unreacted oxide','mCuO = m₀(1−f)',`${a.initialMassG} g × (1−${a.reductionFraction})`,a.unreactedOxideG,'g');
 add('Current oxygen removed','mO = ξ M(O)',`${a.extentMol} mol × ${K.O} g mol⁻¹`,a.oxygenRemovedG,'g');
 add('Hydrogen consumed','mH₂ = ξ M(H₂)',`${a.extentMol} mol × ${K.h2Gmol} g mol⁻¹`,a.hydrogenConsumedG,'g');
 add('Water produced','mH₂O = ξ M(H₂O)',`${a.extentMol} mol × ${K.waterGmol} g mol⁻¹`,a.waterProducedG,'g');
 add('Water collected','mcollected = η marrived',`${q.captureFraction} × ${a.waterArrivedG} g`,a.waterCollectedG,'g');
 add('Water inventory check','mproduced−mcollected−mflight−mescaped',`${a.waterProducedG}−${a.waterCollectedG}−${a.waterInFlightG}−${a.waterEscapedG}`,a.waterResidualG,'g');
 add('Reaction material check','m₀+mH₂−mresidue−mproduced',`${a.initialMassG}+${a.hydrogenConsumedG}−${a.residueG}−${a.waterProducedG}`,a.massResidualG,'g');
 add('Reference Cu:O mass ratio','rref = M(Cu)/M(O)',`${K.Cu} g mol⁻¹ / ${K.O} g mol⁻¹`,s.trueCuORatio,'1');
 if(s.finalWeighEligible){
 add('Recorded residue','mres,read = mf,read−mtare',`${a.finalObservedG} g − ${K.boatTareG} g`,a.observedResidueG,'g');
 add('Recorded oxygen loss','mO,read = m₀,read−mf,read',`${a.initialReadG} g − ${a.finalObservedG} g`,a.observedOxygenLossG,'g');
 add('Apparent ratio; Cu-only inference requires complete reduction','rapp = mres,read/mO,read',a.observedApparentRatio===null?'Undefined: no positive resolved mass loss':`${a.observedResidueG} g / ${a.observedOxygenLossG} g`,a.observedApparentRatio,'1');
 add('Correlated readout lower bound','rlo = max(0,mres,read−g/2)/(mO,read+g)',`max(0,${a.observedResidueG}−${q.gridG}/2)/(${a.observedOxygenLossG}+${q.gridG})`,a.observedRatioLow,'1');
 add('Correlated readout upper bound','rhi = (mres,read+g/2)/(mO,read−g)',a.ratioUpperUnbounded?'Unbounded: the readout cell admits zero oxygen loss':`(${a.observedResidueG}+${q.gridG}/2)/(${a.observedOxygenLossG}−${q.gridG})`,a.observedRatioHigh,'1');
 add('Oxygen estimate from collected-water reading','mO,trap = Δmtrap M(O)/M(H₂O)',`${a.observedTrapGainG} g × ${K.O}/${K.waterGmol}`,a.observedTrapOxygenEstimateG,'g');
 add('Capture-corrected oxygen estimate','mO,corr = mO,trap/η',q.captureFraction===0?'Undefined: zero capture':`${a.observedTrapOxygenEstimateG} g / ${q.captureFraction}`,a.captureCorrectedTrapOxygenG,'g');
 }
 }
 return w;
}
export function fixedRatioTables(raw:FixedRatioRecord){const r=validateFixedRatioRecord(raw);return [
 {title:'Preparation and timing',headers:['Trial','A oxide /g','B oxide /g','B target /1','Capture /1','Grid /g','Physical /s','Guide /s','Chosen /s','Note'],rows:r.trials.map((t,i)=>[i+1,t.massAG,t.massBG,t.completionB,t.captureFraction,t.gridG,t.seconds,t.guideSeconds??'Manual',t.sequenceSeconds??'Manual',t.note])},
 {title:'Observed cooled masses and interpretation',headers:['Trial','Sample','Initial gross /g','Final gross /g','Residue /g','Oxygen loss /g','Apparent ratio /1','Lower /1','Upper /1','Cu-only inference','Interpretation'],rows:r.trials.flatMap((t,i)=>fixedMassRatioState(t).samples.map(a=>[i+1,a.id,a.initialReadG,a.finalObservedG??'Pending',a.observedResidueG??'Pending',a.observedOxygenLossG??'Pending',a.observedApparentRatio??'Undefined',a.observedRatioLow??'Pending',a.ratioUpperUnbounded?'Unbounded':a.observedRatioHigh??'Pending',a.observedCompositionEligible?'Eligible':'Not eligible',a.interpretation]))},
 {title:'Calculated current inventories; not independent measurements',headers:['Trial','Sample','Copper /g','CuO remaining /g','O removed /g','H₂ consumed /g','Water formed /g','Collected /g','In flight /g','Uncaptured /g','Material residual /g'],rows:r.trials.flatMap((t,i)=>fixedMassRatioState(t).samples.map(a=>[i+1,a.id,a.copperG,a.unreactedOxideG,a.oxygenRemovedG,a.hydrogenConsumedG,a.waterProducedG,a.waterCollectedG,a.waterInFlightG,a.waterEscapedG,a.massResidualG]))}
 ];}
export const fixedRatioDisplay=(v:unknown)=>typeof v==='number'?Number(v.toPrecision(8)).toString():String(v);
const esc=(v:unknown)=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function fixedRatioReport(raw:FixedRatioRecord){const r=validateFixedRatioRecord(raw);return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CL-0148 · Combining masses practical</title><style>body{font:16px/1.6 system-ui;margin:32px;color:#172238}section{overflow:auto;margin:24px 0}table{border-collapse:collapse;font-size:12px}td,th{border:1px solid #bac9d9;padding:8px;text-align:left}code{display:block;overflow-wrap:anywhere;background:#f1f5fa;padding:10px}article{break-inside:avoid}@media print{body{margin:12px}table{font-size:9px}section{overflow:visible}}</style><h1>Fixed mass ratios in pure copper(II) oxide</h1><p>Science Atlas 360° · VisionariesAI Labs Private Limited · CL-0148</p><h2>Aim and apparatus</h2><p>Compare elemental combining-mass ratios for two pure CuO samples using virtual reference tubes, boats, cooled balances and water collectors.</p><p>CuO + H₂ → Cu + H₂O. The solid boat loses oxygen; collected water additionally contains hydrogen supplied from outside the boat boundary.</p><h2>Prediction and plan</h2><p>${esc(r.plan)}</p><h2>Procedure and precautions</h2><ol>${fixedRatioProcedure.map(p=>`<li>${esc(p)}</li>`).join('')}</ol><h2>Observation tables</h2>${fixedRatioTables(r).map(t=>`<section><h3>${esc(t.title)}</h3><table><thead><tr>${t.headers.map(v=>`<th>${esc(v)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(row=>`<tr>${row.map(v=>`<td${typeof v==='number'?` data-value="${v}"`:''}>${esc(fixedRatioDisplay(v))}</td>`).join('')}</tr>`).join('')}</tbody></table></section>`).join('')}<h2>Formula substitution and worked calculations</h2><p>Fixed instructional molar masses: Cu ${K.Cu}, O ${K.O}, CuO ${K.cuoGmol}, H₂ ${K.h2Gmol} and H₂O ${K.waterGmol} g mol⁻¹. Readings use positive half-up quantization; displayed arithmetic digits are not certified accuracy. Final observed calculations appear only after the cooled weighing stage.</p>${r.trials.map((t,i)=>`<section><h3>Trial ${i+1}</h3>${fixedRatioCalculations(t).map(w=>`<article><h4>Sample ${w.sample}: ${esc(w.key)}</h4><p>${esc(w.formula)}</p><code data-result="${w.result??'Undefined'}">${esc(w.substitution)} = ${w.result===null?'Undefined / unbounded as stated':fixedRatioDisplay(w.result)} ${esc(w.unit)}</code></article>`).join('')}</section>`).join('')}<h2>Result and conclusion</h2><p>Complete pure references have a model Cu:O ratio of ${fixedRatioDisplay(K.Cu/K.O)}, approximately 4:1. Decide whether the recorded ratios admit that reference within their readout cells. Mixed Cu/CuO residue cannot establish the copper fraction by treating all residue as copper. Compatible readings alone do not prove purity or completion.</p><p>${esc(r.conclusion)}</p><h2>Assumptions and limitations</h2><p>${esc(fixedMassRatioState().scope)}</p><script type="application/json" id="fixed-ratio-record-inputs">${JSON.stringify(r).replace(/</g,'\\u003c')}</script></html>`;}
