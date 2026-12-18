import{tenfoldDilution,validateTenfold,type TenfoldInputs}from'./tenfoldDilution';
export const tenfoldNumber=(v:number)=>v===0?'0':Number(v.toPrecision(11)).toString();
export interface TenfoldRecord{version:1;prediction:string;conclusion:string;trials:{inputs:TenfoldInputs;note:string}[]}
export const emptyTenfoldRecord=():TenfoldRecord=>({version:1,prediction:'',conclusion:'',trials:[]});
export function validateTenfoldRecord(raw:unknown):TenfoldRecord{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new RangeError('Invalid dilution notebook');
 const r=raw as TenfoldRecord,text=(v:unknown)=>{if(typeof v!=='string'||v.length>4000)throw new RangeError('Invalid writing');return v;};
 if(r.version!==1||!Array.isArray(r.trials)||r.trials.length>30)throw new RangeError('Invalid version or trial count');
 return{version:1,prediction:text(r.prediction),conclusion:text(r.conclusion),trials:r.trials.map(t=>({inputs:validateTenfold(t.inputs),note:text(t.note)}))};
}
export function tenfoldObservedSteps(inputs:TenfoldInputs){
 const s=tenfoldDilution(inputs);return Math.min(inputs.steps,Math.floor((s.inputs.seconds+15)/80));
}
export function tenfoldWorkings(inputs:TenfoldInputs,step:number){
 const s=tenfoldDilution(inputs);if(!Number.isInteger(step)||step<0||step>s.inputs.steps)throw new RangeError('Invalid flask');
 const r=s.rows[step],f=tenfoldNumber,D=(inputs.kind==='acid'?1:-1)*r.formalMolL;
 return[
 {id:'factor',formula:'F = (100 mL / 10 mL)^k',substitution:`(100 / 10)^${step}`,value:r.factor,unit:'dimensionless'},
 {id:'formal',formula:'Ck = C0 / F',substitution:`${f(inputs.formalMolL)} / ${r.factor}`,value:r.formalMolL,unit:'mol/L'},
 {id:'amount',formula:'nk = Ck × 0.100 L',substitution:`${f(r.formalMolL)} × 0.100`,value:r.finalSoluteMol,unit:'mol'},
 ...(step?[{id:'transfer',formula:'ntransferred = Cdonor × 0.010 L',substitution:`${f(r.donorFormalMolL)} × 0.010`,value:r.transferredMol!,unit:'mol'}]:[]),
 {id:'excess',formula:'D = +C (strong acid), −C (strong base)',substitution:`${inputs.kind==='acid'?'+':'−'}${f(r.formalMolL)}`,value:D,unit:'mol/L'},
 {id:'hydrogen',formula:D>=0?'H = (D + √(D² + 4Kw)) / 2':'H = 2Kw / (√(D² + 4Kw) − D)',substitution:D>=0?`(${f(D)} + √((${f(D)})² + 4 × 1e-14)) / 2`:`2 × 1e-14 / (√((${f(D)})² + 4 × 1e-14) − (${f(D)}))`,value:r.hydrogenMolL,unit:'mol/L'},
 {id:'hydroxide',formula:'OH = Kw / H',substitution:`1e-14 / ${f(r.hydrogenMolL)}`,value:r.hydroxideMolL,unit:'mol/L'},
 {id:'pH',formula:'pH = −log10(H / (1 mol/L))',substitution:`−log10(${f(r.hydrogenMolL)} / 1)`,value:r.pH,unit:'dimensionless'},
 {id:'change',formula:'ΔpH = pHk − pH0',substitution:`${f(r.pH)} − ${f(s.initial.pH)}`,value:r.deltaPH,unit:'dimensionless'},
 {id:'approximation',formula:'Approximate pH0 ± k; may fail near neutrality',substitution:`${f(s.initial.pH)} ${inputs.kind==='acid'?'+':'−'} ${step}`,value:r.approximatePH,unit:'dimensionless'},
 ];
}
export const tenfoldProcedure=[
 'Predict the pH change. Select the strong acid or base reference and formal stock concentration. Fix temperature at 25 °C and use the same 10 mL aliquot and 100 mL final volume for every stage.',
 'Transfer 10 mL from the mixed stock into a clean 100 mL volumetric flask. Make UP TO the mark with water: 90 mL water under this additive-volume model, not 100 mL water.',
 'Mix the completed flask before comparing pH or taking the next 10 mL aliquot. Repeat using the immediately preceding mixed flask, not the original stock.',
 'Pause at Compare. Record only completed, mixed flasks in the results table; future flask values are predictions until their operations are complete.',
 'Calculate the dilution factor, formal concentration and transferred solute amount. Use litres in n = CV. The same transferred amount is present in that receiving flask after making to volume.',
 'Solve charge balance and water equilibrium for H and OH, then calculate pH and its change. Compare with the approximate one-unit change per stage; test a near-neutral reference to expose its limitation.',
 'Write a result supported by your table and substituted calculations. State assumptions, distinguish model outputs from physical measurements, and do not infer acid strength changed because concentration changed.',
];
export function tenfoldTables(raw:TenfoldRecord){
 const r=validateTenfoldRecord(raw),f=tenfoldNumber;
 return[
 {title:'Operation snapshots',headers:['Trial','Reference','C0 /mol L⁻¹','Stages selected','Teaching time /s','Current operation','Stage','Receiving /mL','Mixed dilutions completed','Interpretation'],rows:r.trials.map((t,i)=>{const s=tenfoldDilution(t.inputs);return[String(i+1),t.inputs.kind,f(t.inputs.formalMolL),String(t.inputs.steps),f(t.inputs.seconds),String(s.operation),s.stage,f(s.receivingMl),String(tenfoldObservedSteps(t.inputs)),t.note];})},
 {title:'Completed mixed-flask results (stock = 0)',headers:['Trial','Flask','Overall factor','Formal C /mol L⁻¹','Transferred solute /mol','Solute in 100 mL /mol','H /mol L⁻¹','OH /mol L⁻¹','pH','ΔpH','Approximate pH'],rows:r.trials.flatMap((t,i)=>tenfoldDilution(t.inputs).rows.slice(0,tenfoldObservedSteps(t.inputs)+1).map(v=>[String(i+1),String(v.step),f(v.factor),f(v.formalMolL),v.transferredMol===null?'Not applicable: stock':f(v.transferredMol),f(v.finalSoluteMol),f(v.hydrogenMolL),f(v.hydroxideMolL),f(v.pH),f(v.deltaPH),f(v.approximatePH)]))},
 ];
}
const esc=(v:unknown)=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function tenfoldReport(raw:TenfoldRecord){
 const r=validateTenfoldRecord(raw),f=tenfoldNumber;
 const tables=tenfoldTables(r).map(t=>`<h3>${esc(t.title)}</h3><div class="table"><table><thead><tr>${t.headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(row=>`<tr>${row.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`).join('');
 const workings=r.trials.map((t,i)=>`<section><h3>Trial ${i+1}</h3>${Array.from({length:tenfoldObservedSteps(t.inputs)+1},(_,step)=>`<h4>Mixed flask ${step}${step===0?' (stock reference)':''}</h4>${tenfoldWorkings(t.inputs,step).map(w=>`<p data-trial="${i+1}" data-flask="${step}" data-calculation="${w.id}" data-result="${w.value}" data-unit="${esc(w.unit)}">${esc(w.formula)}<br>${esc(w.substitution)} = ${f(w.value)} ${esc(w.unit)}</p>`).join('')}`).join('')}</section>`).join('');
 const data=JSON.stringify(r).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
 return`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CL-0176 · Serial tenfold dilution</title><style>body{font:16px/1.6 system-ui;color:#172238;max-width:1100px;margin:24px auto;padding:20px}table{border-collapse:collapse;width:100%;font-size:12px}th,td{border:1px solid #a4b7c7;padding:6px;overflow-wrap:anywhere}.table{overflow:auto}p{white-space:pre-wrap}@media print{body{margin:0;padding:0}table{font-size:9px}}</style><body><h1>Compare pH before and after tenfold dilution</h1><p>CL-0176 · Science Atlas 360° · VisionariesAI Labs Private Limited</p><h2>Aim</h2><p>Compare mixed strong-reference solutions through serial 10-to-100 mL dilution, conserve each transferred aliquot’s solute and evaluate the approximate pH-change rule.</p><h2>Apparatus and principle</h2><p>Virtual stock vessel, 10 mL transfer pipette, 100 mL volumetric flasks, water dispenser and ideal pH probe. Ck=C0/10^k; H−OH=±Ck; H×OH=1e-14 (mol/L)². pH uses the concentration approximation to activity relative to 1 mol/L.</p><h2>Prediction and controlled variables</h2><p>${esc(r.prediction)}</p><h2>Procedure</h2><ol>${tenfoldProcedure.map(v=>`<li>${esc(v)}</li>`).join('')}</ol><h2>Observations</h2>${tables}<h2>Formula substitution and calculations</h2>${workings}<h2>Result and conclusion</h2><p>${esc(r.conclusion)}</p><h2>Precautions and limitations</h2><p>Use the previous mixed flask as donor. Make to 100 mL rather than adding 100 mL water. Stock amount is not all carried into each later flask; only its 10 mL aliquot is transferred. Hydronium itself is not conserved through water equilibration. Near-neutral acid approaches pH 7 from below, base from above; the one-unit rule is approximate. Ideal strong monovalent references at fixed 25 °C; no buffering, activity corrections, volume contraction, CO₂ uptake, temperature changes, probe error or measured mixing kinetics. Teaching positions are operation cues. Results are simulated, not physical measurements. No independent human or official curriculum certification is claimed.</p><script type="application/json" id="tenfold-inputs">${data}</script></body></html>`;
}
