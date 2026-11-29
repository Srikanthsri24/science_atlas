import {combustionChannelState,validateChannelInputs,channelFormation,type ChannelInputs} from './combustionChannels';
import {combustionChannelGuide} from './combustionChannelsGeometry';
export interface ChannelTrial extends ChannelInputs { guideSeconds:number|null; note:string }
export interface ChannelRecord { plan:string; conclusion:string; trials:ChannelTrial[] }
const clean=(v:unknown)=>typeof v==='string'?v.slice(0,4000):'';
const esc=(v:unknown)=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function validateChannelTrial(raw:unknown):ChannelTrial {
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new TypeError('Channel observation required');
 const r=raw as ChannelTrial,q=validateChannelInputs(r);
 if(r.guideSeconds!==null){
  if(typeof r.guideSeconds!=='number')throw new TypeError('Explicit guide time or manual null required');
  const g=combustionChannelGuide(r.guideSeconds);
  if(q.channel!==g.channel||q.conversion!==g.conversion||q.fuelMmol!==1||q.oxygenMmol!==2)throw new RangeError('Guide preparation differs from recorded time');
 }
 return {...q,guideSeconds:r.guideSeconds,note:clean(r.note)};
}
export function validateChannelRecord(raw:unknown):ChannelRecord{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new TypeError('Channel notebook required');
 const r=raw as ChannelRecord;if(!Array.isArray(r.trials)||r.trials.length>40)throw new RangeError('At most 40 observations');
 return {plan:clean(r.plan),conclusion:clean(r.conclusion),trials:r.trials.map(validateChannelTrial)};
}
export const channelHeaders=[
 ['Trial','Selected channel','Initial CH4 / mmol','Initial O2 / mmol','Conversion fraction','Guide seconds or manual','Observation'],
 ['Trial','Capacity / mol','Extent / mol','CH4 remaining / mol','O2 remaining / mol','CO2 / mol','CO / mol','Graphite / mol','H2O(g) / mol','Reference ΔH / kJ mol−1','Released / J'],
 ['Trial','Element','Before / mol atoms','After / mol atoms','After minus before / mol atoms'],
];
export function channelRows(raw:ChannelTrial,index:number){
 const q=validateChannelTrial(raw),s=combustionChannelState(q),n=index+1;
 return [ [[n,s.channel.title,q.fuelMmol,q.oxygenMmol,q.conversion,q.guideSeconds??'Manual',q.note]],
 [[n,s.capacityMol,s.extentMol,s.fuelRemainingMol,s.oxygenRemainingMol,s.co2Mol,s.coMol,s.graphiteMol,s.waterGasMol,s.deltaHKJmol,s.releasedJ]],
 [['C',s.carbonBeforeMol,s.carbonAfterMol],['H',s.hydrogenBeforeMol,s.hydrogenAfterMol],['O',s.oxygenBeforeMol,s.oxygenAfterMol]].map(([e,b,a])=>[n,e,b,a,(a as number)-(b as number)]), ];
}
export interface ChannelWorking {key:string;title:string;formula:string;substitution:string;result:number;unit:string}
export function channelCalculations(raw:ChannelInputs):ChannelWorking[]{
 const s=combustionChannelState(raw),q=s.inputs,r=s.channel.oxygenRatio,out:ChannelWorking[]=[];
 const add=(key:string,title:string,formula:string,substitution:string,result:number,unit='mol')=>out.push({key,title,formula,substitution,result,unit});
 add('fuel','Initial methane','nF = mF / 1000',`${q.fuelMmol} / 1000`,s.fuelMol);
 add('oxygen','Initial oxygen','nO = mO / 1000',`${q.oxygenMmol} / 1000`,s.oxygenMol);
 add('capacity','Stoichiometric capacity','ξmax = min(nF, nO / r)',`min(${s.fuelMol}, ${s.oxygenMol} / ${r})`,s.capacityMol);
 add('extent','Selected reaction extent','ξ = ξmax × f',`${s.capacityMol} * ${q.conversion}`,s.extentMol);
 add('oxygenUsed','Oxygen consumed','nO,used = r × ξ',`${r} * ${s.extentMol}`,s.oxygenUsedMol);
 add('fuelRemaining','Methane left','nF,left = nF − ξ',`${s.fuelMol} - ${s.extentMol}`,s.fuelRemainingMol);
 add('oxygenRemaining','Oxygen left','nO,left = nO − rξ',`${s.oxygenMol} - ${s.oxygenUsedMol}`,s.oxygenRemainingMol);
 add('carbonProduct','Selected carbon product','n(selected C product) = ξ',`${s.extentMol}`,s.extentMol);
 add('water','Gas-water product','nW = 2ξ',`2 * ${s.extentMol}`,s.waterGasMol);
 add('enthalpy','Standard reaction reference','ΔH° = hC + 2hW − hF − rhO',`${s.channel.formationKJmol} + 2 * (${channelFormation.waterGas}) - (${channelFormation.methane}) - ${r} * 0`,s.deltaHKJmol,'kJ/mol');
 add('release','Positive reference heat release','Qrelease = −ΔH° × 1000 × ξ',`-(${s.deltaHKJmol}) * 1000 * ${s.extentMol}`,s.releasedJ,'J');
 add('carbonBefore','Initial carbon atoms','nC,before = nF',`${s.fuelMol}`,s.carbonBeforeMol,'mol atoms');
 add('carbonAfter','Final carbon atoms','nC,after = nF,left + nCO2 + nCO + nC',`${s.fuelRemainingMol} + ${s.co2Mol} + ${s.coMol} + ${s.graphiteMol}`,s.carbonAfterMol,'mol atoms');
 add('hydrogenBefore','Initial hydrogen atoms','nH,before = 4nF',`4 * ${s.fuelMol}`,s.hydrogenBeforeMol,'mol atoms');
 add('hydrogenAfter','Final hydrogen atoms','nH,after = 4nF,left + 2nW',`4 * ${s.fuelRemainingMol} + 2 * ${s.waterGasMol}`,s.hydrogenAfterMol,'mol atoms');
 add('oxygenBefore','Initial oxygen atoms','nO,before = 2nO',`2 * ${s.oxygenMol}`,s.oxygenBeforeMol,'mol atoms');
 add('oxygenAfter','Final oxygen atoms','nO,after = 2nO,left + 2nCO2 + nCO + nW',`2 * ${s.oxygenRemainingMol} + 2 * ${s.co2Mol} + ${s.coMol} + ${s.waterGasMol}`,s.oxygenAfterMol,'mol atoms');
 for(const [e,b,a] of [['C',s.carbonBeforeMol,s.carbonAfterMol],['H',s.hydrogenBeforeMol,s.hydrogenAfterMol],['O',s.oxygenBeforeMol,s.oxygenAfterMol]] as const)
  add(`balance${e}`,`${e} inventory residual`,'residual = after − before',`${a} - ${b}`,a-b,'mol atoms');
 return out;
}
export const channelProcedure=[
 'State the aim: compare explicitly selected methane reaction channels with equal initial fuel and oxygen amounts. Predict the carbon product and relative reference heat.',
 'Set the same preparation for each channel. Record the channel, initial mmol, conversion fraction and whether the observation is manual or a guided snapshot.',
 'Pause at partial conversion. Record remaining reactants and every product in the observation table. Keep water in the gas phase for this reference calculation.',
 'At full permitted conversion, calculate capacity as the smaller of fuel moles and oxygen moles divided by the channel oxygen coefficient. A full conversion fraction does not imply all prepared fuel reacts.',
 'Substitute the formation enthalpies into products minus reactants, then multiply the negative reaction enthalpy by the actual extent and 1000 to obtain positive released joules.',
 'Repeat for all three channels with the same preparation. Check C, H and O inventories separately, compare results and write a conclusion tied to the observed amounts.',
];
export const channelLimitations=[
 'This is a virtual reference-channel comparison. Do not generate carbon monoxide or oxygen-starved flames as a classroom activity.',
 'The channel is selected explicitly. Oxygen amount alone does not predict real exhaust composition, CO/soot yield or flame colour.',
 'Conversion is prescribed; animation time is explanation time, not measured reaction kinetics. Moving atoms illustrate correspondence, not a microscopic pathway.',
 'Standard reference heat uses gas water at 298.15 K; it is not a measured burner heat, flame temperature or gas pressure.',
 'Graphite is an elemental thermochemical reference, not calibrated real soot. Symbolic product trays are accounting aids, not selective physical traps.',
 'A two-methane packet illustrates whole-number atom accounting. It does not display a literal count of molecules in the mmol preparation.',
];
export function channelReport(raw:ChannelRecord){
 const r=validateChannelRecord(raw),table=(headers:string[],rows:unknown[][])=>`<table><thead><tr>${headers.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
 const sets=r.trials.map(channelRows),payload=JSON.stringify(r).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CL-0128 combustion comparison practical</title><style>body{font:16px/1.6 system-ui;max-width:1100px;margin:auto;padding:24px;color:#172238}table{border-collapse:collapse;display:block;overflow-x:auto;margin:24px 0;width:100%}td,th{border:1px solid #cbd5e1;padding:8px;text-align:left}p,code{overflow-wrap:anywhere}h1{line-height:1.2}@media print{body{padding:0;font-size:11px}table{display:table;font-size:9px}article{break-inside:avoid}}</style><h1>Selected combustion channels: practical report</h1><p>Science Atlas 360° · VisionariesAI Labs Private Limited · CL-0128</p><h2>Aim</h2><p>Compare product identities, conserved elements and standard-reference heat for three selected methane channels.</p><h2>Apparatus and materials</h2><p>Virtual methane/oxygen preparation controls, symbolic atom comparison trays, product accounts and formation-enthalpy calculator. No physical flame or gas is prepared.</p><h2>Prediction and plan</h2><p>${esc(r.plan)}</p><h2>Procedure</h2><ol>${channelProcedure.map(x=>`<li>${esc(x)}</li>`).join('')}</ol><h2>Observations</h2>${channelHeaders.map((h,i)=>table(h,sets.flatMap(x=>x[i]))).join('')}<h2>Formulas, substitutions and calculations</h2>${r.trials.map((q,i)=>`<section><h3>Observation ${i+1}</h3>${channelCalculations(q).map(w=>`<article data-working="${esc(w.key)}"><strong>${esc(w.title)}</strong><p>${esc(w.formula)}</p><code>${esc(w.substitution)} = <span data-result="${w.result}">${w.result}</span> ${esc(w.unit)}</code></article>`).join('')}</section>`).join('')}<h2>Result and conclusion</h2><p>${esc(r.conclusion)}</p><h2>Precautions and limitations</h2><ul>${channelLimitations.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><script id="combustion-channels-record-inputs" type="application/json">${payload}</script></html>`;
}
