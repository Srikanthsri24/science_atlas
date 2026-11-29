import { validateCombustion, combustionState, combustionGuide, combustionLossKernel, combustionReference as k, type CombustionInputs } from './combustionTriangle';
export interface CombustionTrial extends CombustionInputs { guideBase:CombustionInputs|null; guideSeconds:number|null; note:string }
export interface CombustionRecord { plan:string; conclusion:string; trials:CombustionTrial[] }
const clean=(v:unknown)=>typeof v==='string'?v.slice(0,4000):'';
const esc=(v:unknown)=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const f=(v:number|null)=>v===null?'Unavailable':Number(v.toPrecision(12)).toString();
export function validateCombustionTrial(raw:unknown):CombustionTrial {
 const q=validateCombustion(raw),r=raw as CombustionTrial;let guideBase:CombustionInputs|null=null;
 if(r.guideSeconds===null){if(r.guideBase!==null)throw new RangeError('Manual observation requires no guide base');}
 else {if(typeof r.guideSeconds!=='number')throw new TypeError('Explicit guide time or manual null required');guideBase=validateCombustion(r.guideBase);if(JSON.stringify(q)!==JSON.stringify(combustionGuide(r.guideSeconds,guideBase).inputs))throw new RangeError('Guide snapshot differs from its source and time');}
 return {...q,guideBase,guideSeconds:r.guideSeconds,note:clean(r.note)};
}
export function validateCombustionRecord(raw:unknown):CombustionRecord {
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new TypeError('Combustion notebook required');
 const r=raw as CombustionRecord;if(!Array.isArray(r.trials)||r.trials.length>40)throw new RangeError('At most40observations');
 return {plan:clean(r.plan),conclusion:clean(r.conclusion),trials:r.trials.map(validateCombustionTrial)};
}
export function combustionSnapshotLabel(q:CombustionTrial){return q.guideSeconds===null?'Manual reference-burner snapshot':q.guideSeconds<170?'Guided snapshot before verification':'Verified guided reference';}
export const combustionHeaders=[
 ['Trial','Initial methane (mmol)','Initial oxygen (mmol)','Initial node rise (K)','Guide seconds or manual','Snapshot status','Chronological controls: seconds, fuel access, oxygen access, igniter W, extra cooling W/K','Student observation'],
 ['Trial','Physical time (s)','CH4 remaining (mol)','O2 remaining (mol)','Reacted CH4 (mol)','CO2 reference product (mol)','H2O gas reference product (mol)','Initial C (mol atoms)','Final C (mol atoms)','Initial H (mol atoms)','Final H (mol atoms)','Initial O (mol atoms)','Final O (mol atoms)','Reaction enabled now?'],
 ['Trial','Initial node (J)','Igniter input (J)','Reaction reference release (J)','Retained reaction heat (J)','Unretained reference export (J)','Environmental heat loss (J)','Final node (J)','Reference node (K)','Node threshold (J)','Initial plus supplied (J)','Stored plus exported/lost (J)','Numerical account residual (J)'],
 ['Trial','Interval','Control segment','Start (s)','End (s)','Duration (s)','Reaction active?','Reaction extent (mol)','Initial node (J)','Final node (J)','Igniter (J)','Reaction release (J)','Retained (J)','Unretained export (J)','Environmental loss (J)','CH4 left (mol)','O2 left (mol)','Interval endpoint'],
];
export function combustionRows(raw:CombustionTrial,index:number){
 const q=validateCombustionTrial(raw),s=combustionState(q),n=index+1;
 return [
  [[n,f(q.fuelMmol),f(q.oxygenMmol),f(q.initialRiseK),q.guideSeconds??'Manual',combustionSnapshotLabel(q),q.history.map(r=>`${f(r.seconds)},${r.fuelGate?'open':'closed'},${r.oxygenGate?'open':'closed'},${f(r.ignitionW)},${f(r.coolingWk)}`).join(' | '),q.note]],
  [[n,...[s.elapsedS,s.fuelRemainingMol,s.oxygenRemainingMol,s.burnedMol,s.carbonDioxideMol,s.waterVapourMol,s.carbonInitialMol,s.carbonFinalMol,s.hydrogenInitialMol,s.hydrogenFinalMol,s.oxygenInitialMol,s.oxygenFinalMol].map(f),s.burning?'Yes':'No']],
  [[n,...[s.initialBodyJ,s.ignitionJ,s.chemicalJ,s.retainedJ,s.exportedJ,s.lossJ,s.bodyJ,s.bodyK,s.thresholdJ,s.energyInputJ,s.energyAccountedJ,s.energyResidualJ].map(f)]],
  s.intervals.map((r,i)=>[n,i+1,r.segment+1,f(r.startS),f(r.endS),f(r.durationS),r.burning?'Yes':'No',...[r.reactionMol,r.initialBodyJ,r.finalBodyJ,r.ignitionJ,r.chemicalJ,r.retainedJ,r.exportedJ,r.lossJ,r.fuelRemainingMol,r.oxygenRemainingMol].map(f),r.event]),
 ];
}
export interface CombustionWorking {key:string;title:string;formula:string;substitution:string;result:number;unit:string;reason:string}
export function combustionCalculations(raw:CombustionInputs):CombustionWorking[]{
 const s=combustionState(raw),q=s.inputs,out:CombustionWorking[]=[];
 const add=(key:string,title:string,formula:string,substitution:string,result:number,unit:string,reason='')=>out.push({key,title,formula,substitution,result,unit,reason});
 const sum=(values:number[])=>values.join(' + ')||'0';
 add('fuelInitial','Prepared methane','nF0 = fuelMmol / 1000',`${q.fuelMmol} / 1000`,s.initialFuelMol,'mol');
 add('oxygenInitial','Prepared oxygen','nO0 = oxygenMmol / 1000',`${q.oxygenMmol} / 1000`,s.initialOxygenMol,'mol');
 add('initialNode','Initial reference-node energy','E0 = C × initialRise',`${k.bodyJK} * ${q.initialRiseK}`,s.initialBodyJ,'J');
 add('threshold','Illustrative reference threshold','Eth = C × thresholdRise',`${k.bodyJK} * ${k.thresholdRiseK}`,s.thresholdJ,'J','This threshold is not measured methane autoignition.');
 add('enthalpy','Selected gas-water reaction reference','dH = (HfCO2 + 2×HfH2Ogas - HfCH4) × 1000',`(${k.carbonDioxideFormationKJmol} + 2 * ${k.waterVapourFormationKJmol} - (${k.methaneFormationKJmol})) * 1000`,-k.releaseJmol,'J/mol','CH4 + 2O2 → CO2 + 2H2O(g), selected standard298.15K formation references; not liquid-water heat.');
 add('elapsed','Chronological physical exposure','t = sum(control durations)',sum(q.history.map(r=>r.seconds)),s.elapsedS,'s');
 add('extent','Total selected reaction extent','x = sum(interval extents)',sum(s.intervals.map(r=>r.reactionMol)),s.burnedMol,'mol');
 add('fuelRemaining','Methane stock account','nFleft = nF0 - x',`${s.initialFuelMol} - ${s.burnedMol}`,s.fuelRemainingMol,'mol');
 add('oxygenRemaining','Oxygen stock account','nOleft = nO0 - 2×x',`${s.initialOxygenMol} - 2 * ${s.burnedMol}`,s.oxygenRemainingMol,'mol');
 add('co2','Carbon-dioxide reference product','nCO2 = x',`${s.burnedMol}`,s.carbonDioxideMol,'mol');
 add('water','Gas-water reference product','nH2Ogas = 2×x',`2 * ${s.burnedMol}`,s.waterVapourMol,'mol');
 add('carbonInitial','Prepared carbon atoms','C0 = nF0',`${s.initialFuelMol}`,s.carbonInitialMol,'mol atoms');
 add('carbonFinal','Final carbon atoms','Cfinal = nFleft + nCO2',`${s.fuelRemainingMol} + ${s.carbonDioxideMol}`,s.carbonFinalMol,'mol atoms');
 add('hydrogenInitial','Prepared hydrogen atoms','H0 = 4×nF0',`4 * ${s.initialFuelMol}`,s.hydrogenInitialMol,'mol atoms');
 add('hydrogenFinal','Final hydrogen atoms','Hfinal = 4×nFleft + 2×nH2Ogas',`4 * ${s.fuelRemainingMol} + 2 * ${s.waterVapourMol}`,s.hydrogenFinalMol,'mol atoms');
 add('oxygenAtomInitial','Prepared oxygen atoms','O0 = 2×nO0',`2 * ${s.initialOxygenMol}`,s.oxygenInitialMol,'mol atoms');
 add('oxygenAtomFinal','Final oxygen atoms','Ofinal = 2×nOleft + 2×nCO2 + nH2Ogas',`2 * ${s.oxygenRemainingMol} + 2 * ${s.carbonDioxideMol} + ${s.waterVapourMol}`,s.oxygenFinalMol,'mol atoms');
 add('ignition','Total igniter input','Qign = sum(interval igniter inputs)',sum(s.intervals.map(r=>r.ignitionJ)),s.ignitionJ,'J');
 add('reactionHeat','Selected reaction-reference heat','Qchem = x × release',`${s.burnedMol} * ${k.releaseJmol}`,s.chemicalJ,'J');
 add('retained','Retained reaction-reference heat','Qretain = eta × Qchem',`${k.retainedFraction} * ${s.chemicalJ}`,s.retainedJ,'J');
 add('exported','Unretained reaction-reference export','Qexport = (1-eta) × Qchem',`(1 - ${k.retainedFraction}) * ${s.chemicalJ}`,s.exportedJ,'J');
 add('loss','Integrated environmental heat loss','Qloss = sum(interval losses)',sum(s.intervals.map(r=>r.lossJ)),s.lossJ,'J');
 add('nodeTemperature','Reference thermal-node temperature','Tnode = Ta + Efinal / C',`${k.ambientK} + ${s.bodyJ} / ${k.bodyJK}`,s.bodyK,'K','This reading is not flame temperature.');
 add('inputAccount','Initial plus supplied energy','Ein = E0 + Qign + Qchem',`${s.initialBodyJ} + ${s.ignitionJ} + ${s.chemicalJ}`,s.energyInputJ,'J');
 add('outputAccount','Stored plus exported/lost energy','Eaccount = Efinal + Qloss + Qexport',`${s.bodyJ} + ${s.lossJ} + ${s.exportedJ}`,s.energyAccountedJ,'J');
 add('residual','Numerical energy-account check','epsilon = E0 + Qign + Qchem - Efinal - Qloss - Qexport',`${s.initialBodyJ} + ${s.ignitionJ} + ${s.chemicalJ} - ${s.bodyJ} - ${s.lossJ} - ${s.exportedJ}`,s.energyResidualJ,'J','Binary64 numerical residual; this check is not a new physical energy source or sink.');
 s.intervals.forEach((r,i)=>{
  const control=q.history[r.segment],lambda=(k.passiveWk+control.coolingWk)/k.bodyJK,power=control.ignitionW+(r.burning?k.retainedFraction*k.releaseJmol*k.reactionMolS:0),equilibrium=power/lambda,x=lambda*r.durationS,a=-Math.expm1(-x),b=combustionLossKernel(x),prefix=`interval${i}:`;
  add(prefix+'decay',`Interval${i+1} thermal decay`,'lambda = (Hpassive + Hextra) / C',`(${k.passiveWk} + ${control.coolingWk}) / ${k.bodyJK}`,lambda,'1/s');
  add(prefix+'power',`Interval${i+1} node input power`,'P = Pign + burningFlag × eta × release × rate',`${control.ignitionW} + ${r.burning?1:0} * ${k.retainedFraction} * ${k.releaseJmol} * ${k.reactionMolS}`,power,'W');
  add(prefix+'decayTime',`Interval${i+1} dimensionless duration`,'z = lambda × dt',`${lambda} * ${r.durationS}`,x,'1');
  add(prefix+'relaxation',`Interval${i+1} thermal response`,'a = -expm1(-z)',`-expm1(-(${x}))`,a,'1','expm1(z) means exp(z)-1; this form retains small positive increments.');
  add(prefix+'equilibrium',`Interval${i+1} equilibrium node energy`,'Eeq = P / lambda',`${power} / ${lambda}`,equilibrium,'J');
  add(prefix+'node',`Interval${i+1} analytic node energy`,'Eend = Estart × exp(-z) + Eeq × a',`${r.initialBodyJ} * exp(-(${x})) + ${equilibrium} * ${a}`,r.finalBodyJ,'J','Thermal events land on the defined threshold; no arbitrary time-stepping or flame-temperature prediction.');
  const kernel=x<.0001?`${x} * ${x} * (0.5 + ${x} * (-1 / 6 + ${x} * (1 / 24 + ${x} * (-1 / 120 + ${x} / 720))))`:`${x} + expm1(-(${x}))`;
  add(prefix+'lossKernel',`Interval${i+1} positive loss kernel`,'b = z - (1-exp(-z))',kernel,b,'1','For z<0.0001 use the displayed Taylor form to avoid cancellation.');
  add(prefix+'loss',`Interval${i+1} environmental heat loss`,'Qloss = Estart × a + Eeq × b',`${r.initialBodyJ} * ${a} + ${equilibrium} * ${b}`,r.lossJ,'J');
 });
 return out;
}
export const combustionProcedure=[
 'State the aim: test selected combustion requirements without equating the igniter switch with sustained combustion heat. This is a virtual reference, not a physical gas experiment.',
 'Record initial methane and oxygen amounts, the initial reference-node temperature rise and the stated illustrative node parameters.',
 'Record chronological control intervals: duration, fuel access, oxygen access, igniter power and additional cooling. Changing a later control must not rewrite an earlier interval.',
 'Begin cold with both reactants present. Compare no igniter with heating until the selected thermal threshold enables reaction.',
 'Remove the igniter after establishment. Observe whether retained combustion heat maintains the reference node above its threshold.',
 'Close one reactant-access gate, then restore access and reheat. Repeat with the other gate. Track remaining stocks and products separately.',
 'Increase heat removal after ignition. Observe thermal extinction and continued cooling of a warm node without inventing further reaction.',
 'Pause and record the four tables. Substitute initial amounts, stoichiometry, reaction-reference heat, thermal-node response and all energy-account terms.',
 'Conclude from the selected controls, material and energy evidence. Explain why the calculated node temperature and threshold are not measured flame temperature or real methane autoignition.',
];
export const combustionLimitations=[
 'Virtual-only selected demand-metered methane/oxygen reference. No real gas preparation, ignition, fire suppression or safety certification is provided.',
 'CH4+2O2→CO2+2H2O(g) is the selected complete channel. No CO, soot, NOx, equilibrium, radiation, real flame kinetics or assurance of complete real combustion is calculated.',
 'Standard298.15K gas-water formation enthalpies define the reaction-reference heat. Actual hot-product sensible enthalpy and liquid-water condensation are not solved.',
 'Heat capacity, thermal threshold, retention, prescribed reaction rate and cooling conductance are explicitly illustrative. The thermal-node reading is not flame temperature or actual autoignition data.',
 'Access gates debit reacting material only. No leaking unreacted gas, feed-line hold-up, reservoir pressure or closed-vessel pressure is modeled.',
 'Flame flicker, gas dots, flow markers and warm-node colours explain the reference state; they are not calibrated molecular trajectories or thermal-radiation measurements.',
];
export function combustionReport(raw:unknown){
 const r=validateCombustionRecord(raw),rows=r.trials.map(combustionRows),titles=['Preparation and chronological controls','Material and element observations','Thermal-node and energy observations','Analytical event intervals'];
 const list=(xs:string[])=>`<ol>${xs.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`;
 const tables=combustionHeaders.map((headers,i)=>`<h2>${titles[i]}</h2><div class="scroll"><table><caption>${titles[i]}</caption><thead><tr>${headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.flatMap(row=>row[i]).map(row=>`<tr>${row.map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`).join('');
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CL-0127 · Combustion triangle practical</title><style>body{font:16px/1.6 system-ui;color:#172238;max-width:1100px;padding:24px;margin:auto}table{border-collapse:collapse;min-width:100%}td,th{border:1px solid #ccd5e4;padding:8px;text-align:left;vertical-align:top}.scroll{overflow:auto}article{border:1px solid #ccd5e4;padding:12px;margin:12px 0;break-inside:avoid}code,p{overflow-wrap:anywhere}code{white-space:normal}@media print{body{padding:0;font-size:10pt}.scroll{overflow:visible}table{font-size:8pt}td,th{padding:3px}}</style><h1>Controlled combustion-triangle reference</h1><p>CL-0127 · Class8 · Science Atlas360° · VisionariesAI Labs Private Limited</p><h2>Aim and prediction</h2><p>Investigate fuel access, oxidizer access and thermal feedback using separate finite material and heat accounts.</p><p>${esc(r.plan)}</p><h2>Materials and model</h2><p>Virtual demand-metered reservoirs, access controls, reference burner node, igniter and additional heat-removal control. No physical experiment was performed. Node heat capacity0.02J/K; threshold rise200K; passive conductance0.002W/K; retention0.1; prescribed hot-state rate0.00001mol/s. These are illustrative reference parameters.</p><h2>Procedure</h2>${list(combustionProcedure)}${tables}<h2>Formulas and worked substitutions</h2>${r.trials.map((q,i)=>combustionCalculations(q).map(b=>`<article data-trial="${i}" data-key="${esc(b.key)}"><h3>Observation${i+1} · ${esc(b.title)}</h3><p class="formula">${esc(b.formula)}</p><code>${esc(b.substitution)}</code><p class="result">${f(b.result)} ${esc(b.unit)}</p><p>${esc(b.reason)}</p></article>`).join('')).join('')}<h2>Result and conclusion</h2><p>${esc(r.conclusion)}</p><h2>Precautions and limitations</h2>${list(combustionLimitations)}<script type="application/json" id="combustion-triangle-record-inputs">${JSON.stringify(r).replace(/</g,'\\u003c')}</script></html>`;
}
