import {neutralizationCurve,observedEquivalence,validateCurve,type CurveInputs} from './neutralizationCurve';
export const curveNumber=(v:number)=>v===0?'0':Number(v.toPrecision(11)).toString();
export function curveWorkings(inputs:CurveInputs){
 const q=neutralizationCurve(inputs),f=curveNumber;
 return[
  {id:'reading',formula:'Vreleased = Rfinal − Rinitial',substitution:`${f(q.readingMl)} − ${f(inputs.initialReadingMl)}`,value:q.releasedMl,unit:'mL'},
  {id:'flight',formula:'Vflight = Vreleased − Varrived',substitution:`${f(q.releasedMl)} − ${f(q.arrivedMl)}`,value:q.inFlightMl,unit:'mL'},
  {id:'volume',formula:'Vtotal = (Vsample + Varrived) / 1000',substitution:`(${f(inputs.sampleMl)} + ${f(q.arrivedMl)}) / 1000`,value:q.volumeL,unit:'L'},
  {id:'sampleAmount',formula:'nsample = Csample Vsample / 1000',substitution:`${f(inputs.sampleMolL)} × ${f(inputs.sampleMl)} / 1000`,value:q.sampleMol,unit:'mol'},
  {id:'titrantAmount',formula:'ntitrant = Ctitrant Varrived / 1000',substitution:`${f(inputs.titrantMolL)} × ${f(q.arrivedMl)} / 1000`,value:q.titrantMol,unit:'mol'},
  {id:'neutralized',formula:'nneutralized = min(nacid, nbase)',substitution:`min(${f(q.acidMol)}, ${f(q.baseMol)})`,value:q.neutralizedMol,unit:'mol'},
  {id:'difference',formula:'D = (nacid − nbase) / Vtotal',substitution:`(${f(q.acidMol)} − ${f(q.baseMol)}) / ${f(q.volumeL)}`,value:q.chargeDifferenceMolL,unit:'mol/L'},
  {id:'hydrogen',formula:q.chargeDifferenceMolL>=0?'H = (D + √(D² + 4Kw)) / 2':'H = 2Kw / (√(D² + 4Kw) − D)',substitution:q.chargeDifferenceMolL>=0?`(${f(q.chargeDifferenceMolL)} + √((${f(q.chargeDifferenceMolL)})² + 4 × 1e-14)) / 2`:`2 × 1e-14 / (√((${f(q.chargeDifferenceMolL)})² + 4 × 1e-14) − (${f(q.chargeDifferenceMolL)}))`,value:q.hydrogenMolL,unit:'mol/L'},
  {id:'hydroxide',formula:'[OH⁻] = Kw / H',substitution:`1e-14 / ${f(q.hydrogenMolL)}`,value:q.hydroxideMolL,unit:'mol/L'},
  {id:'pH',formula:'pH = −log₁₀(H / (1 mol/L))',substitution:`−log₁₀(${f(q.hydrogenMolL)} / 1)`,value:q.pH,unit:'dimensionless'},
  {id:'pOH',formula:'pOH = −log₁₀([OH⁻] / (1 mol/L))',substitution:`−log₁₀(${f(q.hydroxideMolL)} / 1)`,value:q.pOH,unit:'dimensionless'},
  {id:'water',formula:'H × [OH⁻] = Kw',substitution:`${f(q.hydrogenMolL)} × ${f(q.hydroxideMolL)}`,value:q.waterProduct,unit:'(mol/L)²'},
  {id:'charge',formula:'H + [Na⁺] − [OH⁻] − [Cl⁻]',substitution:`${f(q.hydrogenMolL)} + ${f(q.sodiumMolL)} − ${f(q.hydroxideMolL)} − ${f(q.chlorideMolL)}`,value:q.chargeResidualMolL,unit:'mol/L'},
  {id:'prediction',formula:'Veq,predicted = Csample Vsample / Ctitrant',substitution:q.predictedEquivalenceMl===null?'Unsupported: nonzero sample and titrant amounts required.':`${f(inputs.sampleMolL)} × ${f(inputs.sampleMl)} / ${f(inputs.titrantMolL)}`,value:q.predictedEquivalenceMl,unit:'mL'},
 ];
}
export interface CurveTrial {inputs:CurveInputs;note:string}
export interface CurveRecord {version:1;plan:string;conclusion:string;trials:CurveTrial[]}
export const emptyCurveRecord=():CurveRecord=>({version:1,plan:'',conclusion:'',trials:[]});
export function validateCurveRecord(raw:unknown):CurveRecord{
 if(!raw||typeof raw!=='object')throw new RangeError('Invalid curve practical');const r=raw as CurveRecord;
 const text=(v:unknown)=>{if(typeof v!=='string'||v.length>4000)throw new RangeError('Invalid practical writing');return v;};
 if(r.version!==1||!Array.isArray(r.trials)||r.trials.length>30)throw new RangeError('Invalid curve record version/count');
 return{version:1,plan:text(r.plan),conclusion:text(r.conclusion),trials:r.trials.map(t=>({inputs:validateCurve(t.inputs),note:text(t.note)}))};
}
export function curveObservationSeries(raw:CurveRecord){
 const record=validateCurveRecord(raw),groups=new Map<string,{inputs:CurveInputs;trials:number[];volumes:number[]}>();
 record.trials.forEach((trial,i)=>{const p=trial.inputs,key=JSON.stringify({...p,seconds:0});if(!groups.has(key))groups.set(key,{inputs:p,trials:[],volumes:[]});const group=groups.get(key)!;group.trials.push(i+1);group.volumes.push(neutralizationCurve(p).arrivedMl);});
 return [...groups.values()].map(group=>({...group,inference:observedEquivalence(group.inputs,group.volumes)}));
}
export const curveProcedure=[
 'Record sample identity, volume and concentration, titrant concentration, initial burette reading, planned volume and chosen fine-addition interval. Both directions use ideal HCl/NaOH at25°C.',
 'Record a baseline. Run the selected programme and pause to note cumulative readings before, through and after the steep pH change. A virtual aliquot in flight is absent from the receiving volume.',
 'Subtract initial from final burette reading for released volume. Subtract in-flight volume for arrived volume. Use the combined receiving volume for concentration calculations.',
 'Keep initial amounts and excess equivalents separate. Compute the positive hydrogen concentration from charge balance and water autoionization, then apply the logarithm to its ratio to1mol/L.',
 'Save several observations near neutrality. Purple graph points represent saved snapshots; the mint model trace and optional dashed prediction are not independent measurements.',
 'Use observations from one preparation to bracket the neutral point. Report the bracketing volumes and their midpoint, or an observed neutral model point. Do not substitute the known predicted equivalence for missing observations.',
 'Infer sample concentration using the observed equivalence estimate and the1:1stoichiometric ratio. State finite-volume resolution and all ideal-model limits. Repeat with a narrower selected addition region or reverse the titration direction.',
];
export function curveTables(raw:CurveRecord){
 const r=validateCurveRecord(raw),f=curveNumber;
 return[
  {title:'Preparation and addition programme',headers:['Trial','Direction','Sample /mL','Sample /mol L⁻¹','Titrant /mol L⁻¹','Initial reading /mL','Planned /mL','Fine centre /mL','Fine half-width /mL','Time /s'],rows:r.trials.map((t,i)=>[String(i+1),t.inputs.direction,...[t.inputs.sampleMl,t.inputs.sampleMolL,t.inputs.titrantMolL,t.inputs.initialReadingMl,t.inputs.plannedMl,t.inputs.fineCentreMl,t.inputs.fineHalfWidthMl,t.inputs.seconds].map(f)])},
  {title:'Burette readings and pH observations',headers:['Trial','Current reading /mL','Released /mL','In flight /mL','Arrived /mL','pH','pOH','Interpretation'],rows:r.trials.map((t,i)=>{const q=neutralizationCurve(t.inputs);return[String(i+1),...[q.readingMl,q.releasedMl,q.inFlightMl,q.arrivedMl,q.pH,q.pOH].map(f),t.note]})},
  {title:'Chemical amount and charge accounts',headers:['Trial','Receiving volume /L','Sample /mol','Arrived titrant /mol','Neutralized /mol','H₃O⁺ /mol L⁻¹','OH⁻ /mol L⁻¹','Charge residual /mol L⁻¹'],rows:r.trials.map((t,i)=>{const q=neutralizationCurve(t.inputs);return[String(i+1),...[q.volumeL,q.sampleMol,q.titrantMol,q.neutralizedMol,q.hydrogenMolL,q.hydroxideMolL,q.chargeResidualMolL].map(f)]})},
 ];
}
const escape=(v:unknown)=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function curveReport(raw:CurveRecord){
 const r=validateCurveRecord(raw),f=curveNumber;
 const tables=curveTables(r).map(t=>`<h3>${escape(t.title)}</h3><div class="table"><table><thead><tr>${t.headers.map(h=>`<th>${escape(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(row=>`<tr>${row.map(v=>`<td>${escape(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`).join('');
 const calculations=r.trials.map((t,i)=>`<section><h3>Observation ${i+1}: worked calculations</h3>${curveWorkings(t.inputs).map(w=>`<p data-calculation="${w.id}" data-result="${w.value??''}" data-unit="${escape(w.unit)}"><b>${w.id}</b><br>${escape(w.formula)}<br>${escape(w.substitution)} = ${w.value===null?'Unsupported':f(w.value)} ${escape(w.unit)}</p>`).join('')}</section>`).join('');
 const series=curveObservationSeries(r).map((s,i)=>{const b=s.inference;return`<section><h3>Observation series ${i+1} · trials ${s.trials.join(', ')}</h3><p>${escape(b.status)}. ${b.estimateMl===null?'No supported equivalence estimate from these observations.':`Observed interval: ${f(b.lowMl!)}–${f(b.highMl!)} mL. Estimate = (${f(b.lowMl!)} + ${f(b.highMl!)}) / 2 = ${f(b.estimateMl)} mL. Inferred Csample = Ctitrant × Vestimate / Vsample = ${f(s.inputs.titrantMolL)} × ${f(b.estimateMl)} / ${f(s.inputs.sampleMl)} = ${f(b.inferredSampleMolL!)} mol/L.`}</p><p>The midpoint is a finite-resolution model-observation estimate, not a calibrated uncertainty or an independently measured concentration. Prediction and observed inference are kept separate.</p></section>`}).join('');
 const data=JSON.stringify(r).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
 return`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CL-0174 · Neutralization curve practical</title><style>body{font:16px/1.6 system-ui;color:#172238;max-width:1100px;margin:30px auto;padding:20px}table{border-collapse:collapse;width:100%;font-size:12px}th,td{border:1px solid #a4b7c7;padding:6px;overflow-wrap:anywhere}.table{overflow:auto}p{white-space:pre-wrap}section{break-inside:avoid}@media print{body{margin:0;padding:0}table{font-size:9px}}</style><body><h1>Measure an acid–base neutralization curve</h1><p>CL-0174 · Science Atlas360° · VisionariesAI Labs Private Limited</p><h2>Aim</h2><p>Record pH against arrived titrant volume, distinguish burette release from receiving volume, and infer a supported equivalence interval from saved observations.</p><h2>Apparatus and principles</h2><p>Virtual graduated burette, support stand, stopcock, receiving beaker and ideal pH probe. HCl + NaOH → NaCl + H₂O; net ionic H₃O⁺ + OH⁻ →2H₂O. Fixed25°C, complete dissociation, additive volumes and concentration-based Kw=10⁻¹⁴. The reversed direction uses the same1:1equivalent ratio.</p><h2>Prediction and controlled variables</h2><p>${escape(r.plan)}</p><h2>Procedure and observation instructions</h2><ol>${curveProcedure.map(v=>`<li>${escape(v)}</li>`).join('')}</ol><h2>Observations</h2>${tables}<h2>Formula substitution and calculations</h2>${calculations}<h2>Observed equivalence and concentration inference</h2>${series}<h2>Result and conclusion</h2><p>${escape(r.conclusion)}</p><h2>Precautions and limitations</h2><p>Readings and pH are ideal model outputs, not physical measurements. No calibrated electrode response, noise, activities, heat evolution, mixing kinetics or CO₂ uptake. Aliquots are enlarged representations;0.45teaching-second flight and coarse/fine schedule are prescribed. Solutions are tinted for visibility, not an indicator response. A neutral sample control is not evidence of a titration equivalence. Do not merge incompatible preparations. Class placement is editorial pending official mapping; no independent expert certification is claimed.</p><script type="application/json" id="curve-inputs">${data}</script></body></html>`;
}
