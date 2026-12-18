import {hydrogenConcentration,validateHydrogen,type HydrogenInputs} from './hydrogenConcentration';
export const hydrogenNumber=(v:number)=>v===0?'0':Number(v.toPrecision(11)).toString();
export function hydrogenWorkings(inputs:HydrogenInputs){
 const s=hydrogenConcentration(inputs),f=hydrogenNumber;
 return[
  {id:'initialH',formula:'Hinitial = (1 mol/L) × 10⁻pHinitial',substitution:`1 × 10^(−${f(inputs.initialPH)})`,value:s.initialHydrogenMolL,unit:'mol/L'},
  {id:'referenceH',formula:'Hreference = (1 mol/L) × 10⁻pHreference',substitution:`1 × 10^(−${f(inputs.referencePH)})`,value:s.referenceHydrogenMolL,unit:'mol/L'},
  {id:'initialOH',formula:'OHinitial = Kw / Hinitial',substitution:`1e-14 / ${f(s.initialHydrogenMolL)}`,value:s.initialHydroxideMolL,unit:'mol/L'},
  {id:'initialExcess',formula:'Dinitial = Hinitial − OHinitial',substitution:`${f(s.initialHydrogenMolL)} − ${f(s.initialHydroxideMolL)}`,value:s.initialExcessMolL,unit:'mol/L'},
  {id:'comparison',formula:'Hinitial / Hreference = 10^(pHreference − pHinitial)',substitution:`10^(${f(inputs.referencePH)} − ${f(inputs.initialPH)})`,value:s.initialToReferenceRatio,unit:'dimensionless'},
  {id:'volume',formula:'V = (Vsample + Vwater,arrived) / 1000',substitution:`(${f(inputs.sampleMl)} + ${f(s.deliveredWaterMl)}) / 1000`,value:s.volumeL,unit:'L'},
  {id:'dilution',formula:'F = Vtotal / Vsample',substitution:`${f(s.volumeMl)} / ${f(inputs.sampleMl)}`,value:s.dilutionFactor,unit:'dimensionless'},
  {id:'excess',formula:'D = Dinitial / F',substitution:`${f(s.initialExcessMolL)} / ${f(s.dilutionFactor)}`,value:s.excessMolL,unit:'mol/L'},
  {id:'currentH',formula:s.excessMolL>=0?'H = (D + √(D² + 4Kw)) / 2':'H = 2Kw / (√(D² + 4Kw) − D)',substitution:s.excessMolL>=0?`(${f(s.excessMolL)} + √((${f(s.excessMolL)})² + 4 × 1e-14)) / 2`:`2 × 1e-14 / (√((${f(s.excessMolL)})² + 4 × 1e-14) − (${f(s.excessMolL)}))`,value:s.hydrogenMolL,unit:'mol/L'},
  {id:'currentOH',formula:'OH = Kw / H',substitution:`1e-14 / ${f(s.hydrogenMolL)}`,value:s.hydroxideMolL,unit:'mol/L'},
  {id:'pH',formula:'pH = −log₁₀(H / (1 mol/L))',substitution:`−log₁₀(${f(s.hydrogenMolL)} / 1)`,value:s.pH,unit:'dimensionless'},
  {id:'pOH',formula:'pOH = −log₁₀(OH / (1 mol/L))',substitution:`−log₁₀(${f(s.hydroxideMolL)} / 1)`,value:s.pOH,unit:'dimensionless'},
  {id:'amount',formula:'n(H₃O⁺) = H V',substitution:`${f(s.hydrogenMolL)} × ${f(s.volumeL)}`,value:s.hydrogenMol,unit:'mol'},
  {id:'entities',formula:'N(H₃O⁺) = n NA',substitution:`${f(s.hydrogenMol)} × 6.02214076e23`,value:s.hydrogenEntityCount,unit:'entities'},
  {id:'initialSpectator',formula:'nspectator,initial = |Dinitial| Vsample / 1000',substitution:`|${f(s.initialExcessMolL)}| × ${f(inputs.sampleMl)} / 1000`,value:s.counterionInitialMol,unit:'mol'},
  {id:'currentSpectator',formula:'nspectator,current = |D| V',substitution:`|${f(s.excessMolL)}| × ${f(s.volumeL)}`,value:s.counterionCurrentMol,unit:'mol'},
  {id:'waterProduct',formula:'H × OH = Kw',substitution:`${f(s.hydrogenMolL)} × ${f(s.hydroxideMolL)}`,value:s.waterProduct,unit:'(mol/L)²'},
  {id:'naive',formula:'Naive Hinitial/F, ignoring re-equilibration',substitution:`${f(s.initialHydrogenMolL)} / ${f(s.dilutionFactor)}`,value:s.naiveHydrogenMolL,unit:'mol/L'},
 ];
}
export interface HydrogenRecord {version:1;plan:string;conclusion:string;trials:{inputs:HydrogenInputs;note:string}[]}
export const emptyHydrogenRecord=():HydrogenRecord=>({version:1,plan:'',conclusion:'',trials:[]});
export function validateHydrogenRecord(raw:unknown):HydrogenRecord{
 if(!raw||typeof raw!=='object')throw new RangeError('Invalid concentration record');const r=raw as HydrogenRecord;
 const text=(v:unknown)=>{if(typeof v!=='string'||v.length>4000)throw new RangeError('Invalid writing');return v;};
 if(r.version!==1||!Array.isArray(r.trials)||r.trials.length>30)throw new RangeError('Invalid record version/count');
 return{version:1,plan:text(r.plan),conclusion:text(r.conclusion),trials:r.trials.map(t=>({inputs:validateHydrogen(t.inputs),note:text(t.note)}))};
}
export const hydrogenProcedure=[
 'Record initial and reference pH, sample volume, chosen water addition and teaching position. Fixed25°C and unit activity coefficients are assumptions, not a calibration certificate.',
 'Convert each initial/reference pH using H=(1mol/L)10⁻pH. A one-unit pH difference means a tenfold concentration ratio, not a fixed molarity difference.',
 'Run or seek the prescribed dilution. Record reservoir stock, delivered water, receiving volume, current pH, hydrogen and hydroxide concentrations.',
 'Conserve the selected strong-reference spectator amount, not hydronium amount. Calculate the new signed ionic excess and solve water equilibrium before taking a logarithm.',
 'Compare the proper result with naive Hinitial/dilution. Near neutrality, an acid must approach7from below and a base from above when pure water alone is added.',
 'Calculate n=HV using litres and N=nNA if needed. Entity counts are ensemble estimates; no drawn glyph is a literal molecular count.',
 'Include acidic, basic, neutral and no-water controls. Conclude with substituted calculations, observation tables, conserved inventories and the limits of this unbuffered reference model.',
];
export function hydrogenTables(raw:HydrogenRecord){
 const r=validateHydrogenRecord(raw),f=hydrogenNumber;
 return[
  {title:'Preparation and liquid observations',headers:['Trial','Initial pH','Reference pH','Sample /mL','Water planned /mL','Time /s','Water stock /mL','Water arrived /mL','Receiving /mL','Dilution factor','Note'],rows:r.trials.map((t,i)=>{const s=hydrogenConcentration(t.inputs);return[String(i+1),...[t.inputs.initialPH,t.inputs.referencePH,t.inputs.sampleMl,t.inputs.waterMl,t.inputs.seconds,s.waterStockMl,s.deliveredWaterMl,s.volumeMl,s.dilutionFactor].map(f),t.note]})},
  {title:'Concentration, pH and amount accounts',headers:['Trial','Current pH','pOH','H₃O⁺ /mol L⁻¹','OH⁻ /mol L⁻¹','Hinitial/Hreference','n(H₃O⁺) /mol','N(H₃O⁺) /entities','Spectator','Initial spectator /mol','Current spectator /mol','Naive H /mol L⁻¹'],rows:r.trials.map((t,i)=>{const s=hydrogenConcentration(t.inputs);return[String(i+1),...[s.pH,s.pOH,s.hydrogenMolL,s.hydroxideMolL,s.initialToReferenceRatio,s.hydrogenMol,s.hydrogenEntityCount].map(f),s.counterion,...[s.counterionInitialMol,s.counterionCurrentMol,s.naiveHydrogenMolL].map(f)]})},
 ];
}
const esc=(v:unknown)=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function hydrogenReport(raw:HydrogenRecord){
 const r=validateHydrogenRecord(raw),f=hydrogenNumber;
 const tables=hydrogenTables(r).map(t=>`<h3>${esc(t.title)}</h3><div class="table"><table><thead><tr>${t.headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(row=>`<tr>${row.map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`).join('');
 const working=r.trials.map((t,i)=>`<section><h3>Observation ${i+1}: worked calculations</h3>${hydrogenWorkings(t.inputs).map(w=>`<p data-calculation="${w.id}" data-result="${w.value}" data-unit="${esc(w.unit)}"><b>${w.id}</b><br>${esc(w.formula)}<br>${esc(w.substitution)} = ${f(w.value)} ${esc(w.unit)}</p>`).join('')}</section>`).join('');
 const data=JSON.stringify(r).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
 return`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CL-0175 · Hydrogen-ion concentration</title><style>body{font:16px/1.6 system-ui;color:#172238;max-width:1100px;margin:30px auto;padding:20px}table{border-collapse:collapse;width:100%;font-size:12px}th,td{border:1px solid #a4b7c7;padding:6px;overflow-wrap:anywhere}.table{overflow:auto}p{white-space:pre-wrap}section{break-inside:avoid}@media print{body{margin:0;padding:0}table{font-size:9px}}</style><body><h1>Find hydrogen-ion concentration from pH</h1><p>CL-0175 · Science Atlas360° · VisionariesAI Labs Private Limited</p><h2>Aim</h2><p>Convert pH to concentration, compare logarithmic ratios and investigate an explicitly unbuffered reference dilution.</p><h2>Apparatus and principles</h2><p>Virtual water reservoir, negligible-holdup delivery tube, receiving vessel and ideal pH probe. Direct conversion approximates activity by concentration relative to1mol/L. Dilution assumes a monovalent strong-acid/base reference, additive volumes and water equilibrium at25°C.</p><h2>Prediction and controlled variables</h2><p>${esc(r.plan)}</p><h2>Procedure and observation instructions</h2><ol>${hydrogenProcedure.map(v=>`<li>${esc(v)}</li>`).join('')}</ol><h2>Observations</h2>${tables}<h2>Formula substitution and worked results</h2>${working}<h2>Result and conclusion</h2><p>${esc(r.conclusion)}</p><h2>Precautions and limitations</h2><p>A pH value alone does not identify sample composition or buffering. The dilution model applies only to the stated unbuffered strong-reference construction. No temperature change, CO₂ uptake, real electrode response, activity corrections or finite mixing kinetics. Reservoir plus receiving liquid and spectator amount conserve; hydronium amount may change through water equilibration. Naive Hinitial/F is a misconception comparison, not the actual solution. Entity counts are ensemble estimates. Prescribed60–180teaching-second delivery is not measured kinetics;1–13is a UI/model range, not a universal pH bound. No independent expert certification or official curriculum mapping is claimed.</p><script type="application/json" id="hydrogen-inputs">${data}</script></body></html>`;
}
