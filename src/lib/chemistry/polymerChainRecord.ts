import{polymerChainState,polymerModeBasis,validatePolymerChain,type PolymerChainInputs}from './polymerChain';
import{polymerChainGuide,createPolymerComparison,type PolymerComparison}from './polymerChainGeometry';
import{samplePolymerTrajectory}from './polymerChainMotion';
export interface PolymerChainTrial extends PolymerChainInputs{referenceCount:number;horizonNs:number;sampleCount:number;guideSeconds:number|null;note:string}
export interface PolymerChainRecord{plan:string;conclusion:string;trials:PolymerChainTrial[]}
const clean=(v:unknown)=>typeof v==='string'?v.slice(0,4000):'';
const esc=(v:unknown)=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function validatePolymerChainTrial(raw:unknown):PolymerChainTrial{
 const q=validatePolymerChain(raw),r=raw as PolymerChainTrial;
 validatePolymerChain({...q,beadCount:r.referenceCount});
 if(!Number.isFinite(r.horizonNs)||r.horizonNs<=0||r.horizonNs>100000||q.elapsedNs>r.horizonNs||!Number.isInteger(r.sampleCount)||r.sampleCount<1||r.sampleCount>2000)throw new RangeError('Valid trajectory window and1–2000 intervals required');
 if(r.guideSeconds!==null){
  if(typeof r.guideSeconds!=='number')throw new TypeError('Guide seconds or manual null required');
  const g=polymerChainGuide(r.guideSeconds);
  if(JSON.stringify(q)!==JSON.stringify(g.inputs)||r.referenceCount!==g.referenceCount||r.horizonNs!==g.horizonNs||r.sampleCount!==720)throw new RangeError('Guide preparation/provenance mismatch');
 }
 return{...q,referenceCount:r.referenceCount,horizonNs:r.horizonNs,sampleCount:r.sampleCount,guideSeconds:r.guideSeconds,note:clean(r.note)};
}
export function validatePolymerChainRecord(raw:unknown):PolymerChainRecord{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new TypeError('Statistical-chain notebook required');
 const r=raw as PolymerChainRecord;if(!Array.isArray(r.trials)||r.trials.length>30)throw new RangeError('At most30 observations');
 return{plan:clean(r.plan),conclusion:clean(r.conclusion),trials:r.trials.map(validatePolymerChainTrial)};
}
// Small bounded preparation cache; student text never enters a scientific cache key.
const comparisons=new Map<string,PolymerComparison>();
function comparison(q:PolymerChainTrial){
 const key=JSON.stringify({...validatePolymerChain(q),elapsedNs:0,referenceCount:q.referenceCount,horizonNs:q.horizonNs,sampleCount:q.sampleCount});
 let pair=comparisons.get(key);if(pair){comparisons.delete(key);comparisons.set(key,pair);return pair}
 pair=createPolymerComparison(q,q.referenceCount,q.horizonNs,q.sampleCount);comparisons.set(key,pair);if(comparisons.size>4)comparisons.delete(comparisons.keys().next().value!);return pair;
}
function calculateTrialResults(q:PolymerChainTrial){
 const pair=comparison(q);
 return[pair.reference,pair.selected].map((trajectory,i)=>{
  const sample=samplePolymerTrajectory(trajectory,q.elapsedNs),state=polymerChainState({...trajectory.preparation,elapsedNs:sample.timeNs}),n=state.inputs.beadCount;
  const centroid=[0,0,0];for(let j=0;j<n;j++)for(let a=0;a<3;a++)centroid[a]+=sample.relativeNm[j*3+a]/n;
  const beadRows=Array.from({length:n},(_,j)=>{const xyz=Array.from(sample.relativeNm.slice(j*3,j*3+3)),radius2=xyz.reduce((sum,v,a)=>sum+(v-centroid[a])**2,0);return{j,xyz,radius2}});
  return{chain:i===0?'Reference':'Selected',sample,state,centroid,beadRows};
 });
}
// Cache derived results in memory only; persisted records still contain validated inputs.
const resultsCache=new Map<string,ReturnType<typeof calculateTrialResults>>();
export function polymerChainTrialResults(raw:PolymerChainTrial){
 const q=validatePolymerChainTrial(raw),key=JSON.stringify({...q,note:'',guideSeconds:null});
 const cached=resultsCache.get(key);if(cached){resultsCache.delete(key);resultsCache.set(key,cached);return cached}
 const result=calculateTrialResults(q);resultsCache.set(key,result);if(resultsCache.size>128)resultsCache.delete(resultsCache.keys().next().value!);return result;
}
export const polymerChainHeaders=[
 ['Trial','Reference beads','Selected beads','Segment RMS / nm','Temperature / K','Bead friction / kg s−1','Perturbation / nm','Seed','Window / ns','Intervals','Requested time / ns','Guide seconds or manual','Observation'],
 ['Trial','Chain','Stored time / ns','Beads','D / nm² ns−1','Amplitude τ1 / ns','First stress τ1/2 / ns','Sample Rg² / nm²','Expected Rg² / nm²','Sample Re² / nm²','Expected Re² / nm²','Sample first mode x / nm','Expected first mode x / nm'],
 ['Trial','Chain','Stored time / ns','Centre x / nm','Centre y / nm','Centre z / nm','Sample 3D displacement² / nm²','Expected 3D MSD / nm²','Sample projected XY displacement² / nm²','Expected projected MSD / nm²'],
 ['Trial','Chain','Bead (1-based)','Relative x / nm','Relative y / nm','Relative z / nm','Squared distance to sample centroid / nm²'],
];
export function polymerChainRows(raw:PolymerChainTrial,index:number){
 const q=validatePolymerChainTrial(raw),n=index+1,results=polymerChainTrialResults(q);
 return[
 [[n,q.referenceCount,q.beadCount,q.segmentNm,q.temperatureK,q.frictionKgS,q.perturbationNm,q.seed,q.horizonNs,q.sampleCount,q.elapsedNs,q.guideSeconds??'Manual',q.note]],
 results.map(({chain,state:s,sample:f})=>[n,chain,f.timeNs,s.inputs.beadCount,s.diffusionNm2Ns,s.amplitudeTauNs,s.stressTauNs,f.sampleRg2Nm2,s.meanRg2Nm2,f.sampleRe2Nm2,s.meanRe2Nm2,f.modesNm[0],s.modeMeanNm]),
 results.map(({chain,state:s,sample:f})=>[n,chain,f.timeNs,...f.centreNm,f.sampleCentreDisplacement2Nm2,s.centreMsd3DNm2,f.centreNm[0]**2+f.centreNm[1]**2,s.centreMsd2DNm2]),
 results.flatMap(({chain,beadRows})=>beadRows.map(b=>[n,chain,b.j+1,...b.xyz,b.radius2])),
 ];
}
export function polymerChainCalculations(raw:PolymerChainTrial){
 return polymerChainTrialResults(raw).map(({chain,state:s,sample,beadRows})=>{
  const q=s.inputs,n=q.beadCount,out:{key:string;title:string;formula:string;substitution:string;result:number;unit:string}[]=[];
  const add=(key:string,title:string,formula:string,substitution:string,result:number,unit:string)=>out.push({key,title,formula,substitution,result,unit});
  add('segment','Segment RMS length in metres','b_m = b_nm × 10⁻9',`${q.segmentNm} * 1e-9`,s.segmentM,'m');
  add('time','Actual stored time in seconds','t_s = sampled time_ns × 10⁻9',`${q.elapsedNs} * 1e-9`,s.elapsedS,'s');
  add('thermal','Thermal energy scale','E = kB T',`1.380649e-23 * ${q.temperatureK}`,s.thermalJ,'J');
  add('spring','Gaussian statistical spring constant','k = 3 kB T/b_m²',`3 * ${s.thermalJ} / (${s.segmentM} * ${s.segmentM})`,s.springNPerM,'N/m');
  add('friction','Whole-chain local-friction sum','ζchain = N ζ',`${n} * ${q.frictionKgS}`,s.totalFrictionKgS,'kg/s');
  add('diffusionSI','Centre diffusion in SI units','D = kB T/(Nζ)',`${s.thermalJ} / ${s.totalFrictionKgS}`,s.diffusionM2S,'m2/s');
  add('diffusion','Centre diffusion in nm²/ns','Dnm = DSI × 10⁹',`${s.diffusionM2S} * 1e9`,s.diffusionNm2Ns,'nm2/ns');
  add('lambda','First finite open-chain eigenvalue','λ1 = 4sin²(π/(2N))',`4 * sin(pi / (2 * ${n})) * sin(pi / (2 * ${n}))`,s.eigenvalue,'1');
  add('tauSI','First conformational amplitude time','τ1 = ζ/(k λ1)',`${q.frictionKgS} / (${s.springNPerM} * ${s.eigenvalue})`,s.amplitudeTauS,'s');
  add('tau','Amplitude time in nanoseconds','τns = τs × 10⁹',`${s.amplitudeTauS} * 1e9`,s.amplitudeTauNs,'ns');
  add('stressTau','First-mode quadratic-stress time','τstress,1 = τamplitude,1/2',`${s.amplitudeTauNs} / 2`,s.stressTauNs,'ns');
  add('decay','Mean first-mode decay factor','c = exp(−t/τ1)',`exp(-${q.elapsedNs} / ${s.amplitudeTauNs})`,s.decay,'1');
  add('meanMode','Expected first-mode x amplitude','a(t) = a0 c',`${q.perturbationNm} * ${s.decay}`,s.modeMeanNm,'nm');
  add('eqRe2','Equilibrium mean-square end-to-end distance','⟨Re²⟩eq = (N−1)b²',`(${n} - 1) * ${q.segmentNm} * ${q.segmentNm}`,s.equilibriumRe2Nm2,'nm2');
  add('eqRg2','Finite equilibrium radius of gyration squared','⟨Rg²⟩eq = (N²−1)b²/(6N)',`(${n} * ${n} - 1) * ${q.segmentNm} * ${q.segmentNm} / (6 * ${n})`,s.equilibriumRg2Nm2,'nm2');
  add('meanMode2','Squared mean first-mode amplitude','a² = a(t) × a(t)',`${s.modeMeanNm} * ${s.modeMeanNm}`,s.modeMeanSquareNm2,'nm2');
  add('endBasis','Endpoint difference of normalized first mode','Δu1 = −2√(2/N)cos(π/(2N))',`-2 * sqrt(2 / ${n}) * cos(pi / (2 * ${n}))`,s.endpointModeDifference,'1');
  add('meanRe2','Expected squared end-to-end distance with perturbation','⟨Re²⟩ = ⟨Re²⟩eq + Δu1² a²',`${s.equilibriumRe2Nm2} + ${s.endpointModeDifference} * ${s.endpointModeDifference} * ${s.modeMeanSquareNm2}`,s.meanRe2Nm2,'nm2');
  add('meanRg2','Expected gyration square with perturbation','⟨Rg²⟩ = ⟨Rg²⟩eq + a²/N',`${s.equilibriumRg2Nm2} + ${s.modeMeanSquareNm2} / ${n}`,s.meanRg2Nm2,'nm2');
  add('rmsRe','Ensemble RMS end-to-end length','Rrms = √⟨Re²⟩',`sqrt(${s.meanRe2Nm2})`,s.rmsEndNm,'nm');
  add('rmsRg','Ensemble RMS gyration radius','Rgrms = √⟨Rg²⟩',`sqrt(${s.meanRg2Nm2})`,s.rmsGyrationNm,'nm');
  add('msd3','Three-dimensional ensemble centre MSD','MSD3 = 6Dt',`6 * ${s.diffusionNm2Ns} * ${q.elapsedNs}`,s.centreMsd3DNm2,'nm2');
  add('msd2','Projected ensemble centre MSD','MSDxy = 4Dt',`4 * ${s.diffusionNm2Ns} * ${q.elapsedNs}`,s.centreMsd2DNm2,'nm2');
  add('rmsCentre','Ensemble RMS centre displacement','ΔRrms = √MSD3',`sqrt(${s.centreMsd3DNm2})`,s.centreRms3DNm,'nm');
  const first=beadRows[0].xyz,last=beadRows.at(-1)!.xyz;
  add('sampleRe2','Individual sample end-to-end square','Re,sample² = sum_axes(r_last−r_first)²',first.map((v,a)=>`(${last[a]} - (${v})) * (${last[a]} - (${v}))`).join(' + '),sample.sampleRe2Nm2,'nm2');
  add('sampleRg2','Individual sample gyration square','Rg,sample² = sum_j|r_j−sample centroid|²/N',`(${beadRows.map(b=>b.radius2).join(' + ')}) / ${n}`,sample.sampleRg2Nm2,'nm2');
  add('sampleCentre3','Individual sample 3D centre displacement square','|ΔR|² = X²+Y²+Z²',sample.centreNm.map(v=>`(${v}) * (${v})`).join(' + '),sample.sampleCentreDisplacement2Nm2,'nm2');
  add('sampleMode','Individual sample first-mode x amplitude','X1 = sum_j u1(j) r_j,x',beadRows.map(b=>`(${polymerModeBasis(n,1,b.j)}) * (${b.xyz[0]})`).join(' + '),sample.modesNm[0],'nm');
  add('sampleCentre2','Projected individual centre displacement square','|ΔRxy|² = X²+Y²',sample.centreNm.slice(0,2).map(v=>`(${v}) * (${v})`).join(' + '),sample.centreNm[0]**2+sample.centreNm[1]**2,'nm2');
  add('projectedRms','Projected ensemble RMS centre displacement','ΔRxy,rms = √MSDxy',`sqrt(${s.centreMsd2DNm2})`,Math.sqrt(s.centreMsd2DNm2),'nm');
  return{chain,actualTimeNs:sample.timeNs,workings:out};
 });
}
export const polymerChainProcedure=[
 'State the aim: compare a selected chain with a reference while fixing statistical segment size, temperature and local bead friction. A statistical bead is not necessarily one chemical repeat unit.',
 'Record both bead counts, segment RMS length, temperature, friction, initial first-mode perturbation and deterministic seed. Record the model-time window and number of stored intervals.',
 'Start at zero model time. Distinguish the sampled chain coordinates from ensemble coil-size expectations. The initial perturbation is applied to one normalized mode, not every bond independently.',
 'Advance time and pause. Record both requested time and the actual stored sample time at or before it. Smooth interpolation is for drawing; practical observations always reconstruct a stored stochastic sample.',
 'Use the centroid-relative bead coordinates to calculate sample end-to-end distance and gyration square. Compare with the finite-chain expectations; one noisy snapshot need not follow the average ordering.',
 'Record centre x,y,z and compare the individual squared displacement with ensemble6Dt. A projected XY trace omits z and has ensemble4Dt, so do not substitute it for the three-dimensional value.',
 'Calculate diffusion, first conformational amplitude time, first-mode mean decay and the first quadratic-stress time separately. The stress time is half the amplitude time in this reference, not a universal material constant.',
 'Repeat with matched bead counts/same seed as a reproducibility control, different seeds for sample variation, and zero perturbation for equilibrium fluctuations. Conclude which changes follow the selected ideal model and which real-polymer properties it cannot establish.',
];
export const polymerChainLimitations=[
 'Ideal open Gaussian chain with independent local friction; no excluded-volume, hydrodynamic, entanglement, crosslinking, finite-extension or bond-breaking model.',
 'Statistical beads/springs are coarse-grained units, not atomic geometry or automatically chemical degree of polymerization. Bead marker radii are qualitative.',
 'Temperature and bead friction are independently selected parameters, not measured solvent calibration. No universal tensile strength, viscosity or melting prediction.',
 'Exact OU/Brownian update formulas are sampled at finite times with deterministic pseudo-random normals. Fast motion may be unresolved; linear drawing interpolation adds no exact observation.',
 'Both main views follow chain centres at equal nm scale. Separate projected paths/readouts represent centre translation; no hidden path wrapping or coordinate clamping.',
 'Single samples differ from ensemble expectations. Displayed floating precision is not instrument uncertainty. Internal functional review is separate from official board mapping or independent human expert certification.',
];
export function polymerChainReport(raw:PolymerChainRecord){
 const r=validatePolymerChainRecord(raw),sets=r.trials.map(polymerChainRows),payload=JSON.stringify(r).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
 const table=(headers:string[],rows:unknown[][])=>`<table><thead><tr>${headers.map(v=>`<th>${esc(v)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CL-0134 polymer-chain practical</title><style>body{font:16px/1.6 system-ui;max-width:1200px;margin:auto;padding:24px;color:#172238}table{display:block;overflow:auto;border-collapse:collapse;width:100%;margin:24px 0}td,th{border:1px solid #cbd5e1;padding:8px;text-align:left}p,code{overflow-wrap:anywhere}@page{size:A4 landscape;margin:12mm}@media print{body{padding:0;font-size:11px;max-width:none}table{display:table;table-layout:fixed;font-size:9px}td,th{overflow-wrap:anywhere}tr,article{break-inside:avoid}}</style><h1>Polymer-chain length and a stated property model</h1><p>Science Atlas360° · VisionariesAI Labs Private Limited · CL-0134</p><h2>Aim</h2><p>Compare finite Gaussian statistical chains: sampled conformations, ensemble coil size, centre diffusion and mode relaxation under declared reference assumptions.</p><h2>Apparatus and model</h2><p>Virtual microscopic statistical-chain workbench, common nm scale, centre-following view, projected displacement trace and seeded exact-time sample recorder. This is a computational investigation, not named-polymer calibration.</p><h2>Prediction and plan</h2><p>${esc(r.plan)}</p><h2>Procedure</h2><ol>${polymerChainProcedure.map(v=>`<li>${esc(v)}</li>`).join('')}</ol><h2>Observation tables and coordinate appendix</h2>${polymerChainHeaders.map((headers,i)=>table(headers,sets.flatMap(v=>v[i]))).join('')}<h2>Formulas and worked substitutions</h2>${r.trials.map((q,i)=>`<section><h3>Observation ${i+1}</h3>${polymerChainCalculations(q).map(group=>`<h4>${esc(group.chain)} · actual stored time ${group.actualTimeNs}ns</h4>${group.workings.map(w=>`<article data-chain="${esc(group.chain)}" data-working="${esc(w.key)}"><strong>${esc(w.title)}</strong><p>${esc(w.formula)}</p><code>${esc(w.substitution)} = <span data-result="${w.result}">${w.result}</span> ${esc(w.unit)}</code></article>`).join('')}`).join('')}</section>`).join('')}<h2>Result and conclusion</h2><p>${esc(r.conclusion)}</p><h2>Precautions and limitations</h2><ul>${polymerChainLimitations.map(v=>`<li>${esc(v)}</li>`).join('')}</ul><script id="polymer-chain-record-inputs" type="application/json">${payload}</script></html>`;
}
