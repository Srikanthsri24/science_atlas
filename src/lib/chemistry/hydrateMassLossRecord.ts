import{hydrateMassLossState,hydrateScenarioLabels,validateHydrateInputs,type HydrateInputs}from'./hydrateMassLoss';
export interface HydrateTrial extends HydrateInputs{note:string}
export interface HydrateRecord{version:1;plan:string;conclusion:string;trials:HydrateTrial[]}
export interface HydrateWorking{group:string;key:string;formula:string;substitution:string;result:number|null;unit:string;status:'value'|'pending'|'unresolved'}
export interface HydrateTable{title:string;headers:string[];rows:(string|number)[][]}
export const hydrateProcedure=[
 'Record the assigned salt identity, sample mass, balance reporting grid and selected scenario. The water-removal trajectory is a prescribed teaching model, not a measured heating-rate law.',
 'Record the dry crucible and lid together. Keep the same crucible and lid throughout; tare subtraction requires both readings to refer to the same assembly.',
 'After loading, record the cooled initial gross mass and subtract the empty assembly reading to obtain the reported initial sample mass.',
 'Follow each separate heating, cooling and weighing stage. No sample balance reading is available while the crucible is being heated or cooled. Representative vapor markers show material leaving, not calibrated steam flow.',
 'At each cooled weighing stage, record gross mass and calculate the residue reading by subtracting the empty assembly reading. Retain every successive cycle reading.',
 'Calculate the change from the previous cooled gross reading. Here the declared comparison criterion is an absolute change no larger than one balance reporting step; this does not establish calibrated uncertainty or prove complete dehydration.',
 'Under the dry-residue and no-loss assumptions, calculate apparent water loss as initial gross minus final cooled gross. Divide by the declared water molar mass to obtain an apparent water amount.',
 'Divide the reported residue mass by the declared anhydrous-salt molar mass. Divide apparent water amount by apparent salt amount; keep the numerical ratio and rounding limitations rather than forcing an integer hydrate formula.',
 'Compare complete drying, insufficient heating, spillage and moisture reabsorption. State whether each assumption is supported by the assigned scenario. Stable mass alone cannot validate salt identity, purity or a single hydrate phase.',
];
export function emptyHydrateRecord():HydrateRecord{return{version:1,plan:'Compare repeated cooled gross masses. Calculate the apparent water:salt amount ratio, then assess whether the dry-residue, pure-sample and no-material-loss assumptions are justified.',conclusion:'',trials:[]}}
function writing(x:unknown){if(typeof x!=='string'||x.length>4000)throw new RangeError('Practical writing must be a string of at most4000characters');return x}
export function validateHydrateRecord(raw:HydrateRecord):HydrateRecord{
 if(!raw||typeof raw!=='object'||raw.version!==1||!Array.isArray(raw.trials)||raw.trials.length>30)throw new RangeError('Supported hydrate notebook required');
 return{version:1,plan:writing(raw.plan),conclusion:writing(raw.conclusion),trials:raw.trials.map(t=>({...validateHydrateInputs(t),note:writing(t.note)}))};
}
export function appendHydrateTrial(raw:HydrateRecord,q:HydrateInputs,note=''){const r=validateHydrateRecord(raw);if(r.trials.length>=30)throw new RangeError('Notebook contains30observations');return{...r,trials:[...r.trials,{...validateHydrateInputs(q),note:writing(note)}]}}
export function hydrateDisplay(x:string|number){return typeof x==='number'?Number(x.toPrecision(10)).toString():x}
const fmt=(x:number)=>Number(x.toPrecision(13)).toString();
export function hydrateCalculations(q:HydrateInputs):HydrateWorking[]{
 const s=hydrateMassLossState(q),out:HydrateWorking[]=[];
 const put=(group:string,key:string,formula:string,substitution:string,result:number|null,unit:string,status:HydrateWorking['status']=result===null?'pending':'value')=>out.push({group,key,formula,substitution,result,unit,status});
 put('Declared conditions','Balance reporting step','g = declared reporting step',`${fmt(q.gridG)} g`,q.gridG,'g');
 put('Declared conditions','Water molar mass','Mw = declared water molar mass',`${fmt(s.waterMolarGmol)} g mol⁻¹`,s.waterMolarGmol,'g mol⁻¹');
 put('Declared conditions','Anhydrous salt molar mass','Ms = declared salt molar mass',`${fmt(s.reference.saltMolarGmol)} g mol⁻¹`,s.reference.saltMolarGmol,'g mol⁻¹');
 put('Released initial weighing','Empty assembly readout','T = rounded dry crucible and lid reading',s.tareReadG===null?'Await the dry assembly reading':`${fmt(s.tareReadG)} g`,s.tareReadG,'g');
 put('Released initial weighing','Loaded assembly readout','I = rounded initial loaded reading',s.initialGrossReadG===null?'Await the loaded assembly reading':`${fmt(s.initialGrossReadG)} g`,s.initialGrossReadG,'g');
 put('Released initial weighing','Initial sample from tare','m(initial) = I − T',s.initialNetReadG===null?'Await the loaded reading and tare':`${fmt(s.initialGrossReadG!)} − ${fmt(s.tareReadG!)} g`,s.initialNetReadG,'g');
 for(const reading of s.readings){
  const group=`Cooled cycle ${reading.cycle}`;
  put(group,'Cooled gross mass','F = rounded cooled assembly reading',`${fmt(reading.grossG)} g`,reading.grossG,'g');
  put(group,'Reported residue mass','m(residue) = F − T',`${fmt(reading.grossG)} − ${fmt(s.tareReadG!)} g`,reading.netResidueG,'g');
  put(group,'Apparent water loss','m(apparent water) = I − F',`${fmt(s.initialGrossReadG!)} − ${fmt(reading.grossG)} g`,reading.apparentWaterLossG,'g');
  const previous=s.readings[reading.cycle-2];
  put(group,'Successive cooled mass change','Δm = F(previous) − F(current)',previous?`${fmt(previous.grossG)} − ${fmt(reading.grossG)} g`:'A second cooled reading is needed',reading.successiveChangeG,'g',previous?'value':'pending');
 }
 const last=s.latest;
 put('Apparent amount ratio','Water amount under assumptions','n(water) = m(apparent water)/Mw',last?`${fmt(last.apparentWaterLossG)} g / ${fmt(s.waterMolarGmol)} g mol⁻¹`:'Await a cooled cycle reading',s.apparentWaterAmountMol,'mol',last&&s.apparentWaterAmountMol===null?'unresolved':s.apparentWaterAmountMol===null?'pending':'value');
 put('Apparent amount ratio','Salt amount under assumptions','n(salt) = m(residue)/Ms',last?`${fmt(last.netResidueG)} g / ${fmt(s.reference.saltMolarGmol)} g mol⁻¹`:'Await a cooled cycle reading',s.apparentSaltAmountMol,'mol',last&&s.apparentSaltAmountMol===null?'unresolved':s.apparentSaltAmountMol===null?'pending':'value');
 put('Apparent amount ratio','Apparent hydration ratio','x(apparent) = n(water)/n(salt)',s.apparentHydrationRatio===null?'A positive reported residue and nonnegative apparent loss are required':`${fmt(s.apparentWaterAmountMol!)} mol / ${fmt(s.apparentSaltAmountMol!)} mol`,s.apparentHydrationRatio,'1',last&&s.apparentHydrationRatio===null?'unresolved':s.apparentHydrationRatio===null?'pending':'value');
 return out;
}
export function hydrateTables(raw:HydrateRecord):HydrateTable[]{
 const r=validateHydrateRecord(raw),tables:HydrateTable[]=[
  {title:'Assigned conditions and initial readings',headers:['Trial','Salt','Scenario','Assigned sample /g','Grid /g','Position /s','Empty assembly /g','Initial gross /g','Reported sample /g','Note'],rows:[]},
  {title:'Cooled heat–cool–weigh observations',headers:['Trial','Cycle','Release /s','Cooled gross /g','Reported residue /g','Apparent loss /g','Successive change /g','Within one-step comparison criterion'],rows:[]},
  {title:'Apparent formula calculation under assumptions',headers:['Trial','Water amount /mol','Assumed salt amount /mol','Apparent ratio /1','Observation criterion','Conclusion status'],rows:[]},
  {title:'Model reference audit of the inference assumptions',headers:['Trial','At last weighing: water remaining /g','Salt spilled /g','Air moisture received /g','Dry residue','No spillage or reabsorption','Formula assumptions supported'],rows:[]},
 ];
 r.trials.forEach((q,i)=>{const s=hydrateMassLossState(q),n=i+1;
  tables[0].rows.push([n,s.reference.saltFormula,hydrateScenarioLabels[q.scenario],q.sampleG,q.gridG,q.seconds,s.tareReadG??'Pending',s.initialGrossReadG??'Pending',s.initialNetReadG??'Pending',q.note]);
  if(!s.readings.length)tables[1].rows.push([n,'Pending','Pending','Pending','Pending','Pending','Pending','Pending']);
  for(const a of s.readings)tables[1].rows.push([n,a.cycle,a.releasedAtSeconds,a.grossG,a.netResidueG,a.apparentWaterLossG,a.successiveChangeG??'Second reading needed',a.constantMassCriterion===null?'Second reading needed':a.constantMassCriterion?'Yes':'No']);
  tables[2].rows.push([n,s.apparentWaterAmountMol??(s.latest?'Unresolved':'Pending'),s.apparentSaltAmountMol??(s.latest?'Unresolved':'Pending'),s.apparentHydrationRatio??(s.latest?'Unresolved':'Pending'),s.constantMassCriterion===null?'Second reading needed':s.constantMassCriterion?'Within one reporting step':'More than one reporting step',s.conclusionStatus.replaceAll('_',' ')]);
  tables[3].rows.push([n,s.latest?.referenceWaterRemainingG??'Pending',s.latest?.referenceSaltSpilledG??'Pending',s.latest?.referenceReabsorbedG??'Pending',s.latestReferenceDry===null?'Pending':s.latestReferenceDry?'Yes':'No',s.latestReferenceClean===null?'Pending':s.latestReferenceClean?'Yes':'No',s.latest?s.referenceFormulaAssumptionsSatisfied?'Yes':'No':'Pending']);
 });return tables;
}
const esc=(x:unknown)=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function hydrateReport(raw:HydrateRecord){const r=validateHydrateRecord(raw);return`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CL-0152 · Hydrate mass-loss practical</title><style>body{font:16px/1.6 system-ui;color:#172238;margin:32px}section{overflow:auto;margin:24px 0}table{border-collapse:collapse;font-size:12px}td,th{border:1px solid #bac9d9;padding:8px;text-align:left}code{display:block;overflow-wrap:anywhere;background:#f1f5fa;padding:10px}article{break-inside:avoid}@media print{body{margin:12px}table{font-size:9px}section{overflow:visible}article{font-size:11px}}</style><h1>Determine a hydrate formula from mass loss</h1><p>Science Atlas 360° · VisionariesAI Labs Private Limited · CL-0152</p><h2>Aim</h2><p>Use repeated cooled crucible readings to calculate an apparent water:salt amount ratio and assess the assumptions needed for hydrate-formula inference.</p><h2>Prediction and plan</h2><p>${esc(r.plan)}</p><h2>Principle</h2><p>m(initial) = I − T; m(residue) = F − T; m(apparent water) = I − F; n(water) = m(apparent water)/Mw; n(salt) = m(residue)/Ms; x(apparent) = n(water)/n(salt). These amounts assume lost mass is water and retained residue is the declared anhydrous salt. No ratio is automatically converted into a certified integer formula.</p><h2>Procedure and recording instructions</h2><ol>${hydrateProcedure.map(x=>`<li>${esc(x)}</li>`).join('')}</ol><h2>Observations</h2><p>Reference-audit rows describe the last released cooled weighing. They are model knowledge, not additional balance measurements. Keep them separate from released observations.</p>${hydrateTables(r).map(t=>`<section><h3>${esc(t.title)}</h3><table><thead><tr>${t.headers.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(row=>`<tr>${row.map(x=>`<td${typeof x==='number'?` data-value="${x}"`:''}>${esc(hydrateDisplay(x))}</td>`).join('')}</tr>`).join('')}</tbody></table></section>`).join('')}<h2>Formula substitution and worked calculations</h2>${r.trials.map((q,i)=>`<section><h3>Trial ${i+1}</h3>${hydrateCalculations(q).map(w=>`<article><h4>${esc(w.group)}: ${esc(w.key)}</h4><p>${esc(w.formula)}</p><code data-result="${w.result??w.status}" data-status="${w.status}" data-unit="${esc(w.unit)}">${esc(w.substitution)} = ${w.result===null?(w.status==='pending'?'Pending release':'Unresolved from reported data')+' ('+esc(w.unit)+')':esc(hydrateDisplay(w.result))+' '+esc(w.unit)}</code></article>`).join('')}</section>`).join('')}<h2>Result and conclusion</h2><p>${esc(r.conclusion)}</p><p>State the apparent ratio, whether repeated cooled masses satisfy the declared comparison criterion, and whether the dry-residue and no-loss assumptions hold. A stable reading can coexist with retained water, spilled salt or reabsorption. Avoid claiming unique species, purity or crystallographic identity from these masses alone.</p><h2>Assumptions and limitations</h2><p>${esc(hydrateMassLossState().scope)}</p><script type="application/json" id="hydrate-mass-loss-inputs">${JSON.stringify(r).replace(/</g,'\\u003c')}</script></html>`}
