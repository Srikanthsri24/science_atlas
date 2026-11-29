/** Original carbon-compartment reference model; rates are illustrative, not
 * measured product lifetimes or a ready-biodegradability certification. */
export interface BiodegradationInputs{
 initialCarbonMg:number;days:number;activity:number;fragmentDay:number;
 biomassYield:number;turnoverDay:number;capture:number;blankMgDay:number;
}
export const defaultBiodegradation:BiodegradationInputs={initialCarbonMg:10,days:28,activity:1,fragmentDay:.08,biomassYield:.4,turnoverDay:.03,capture:.9,blankMgDay:.05};
export const biodegradationReferences=[
 {id:'susceptible',label:'Susceptible reference',baseRateDay:.12,colour:'#82dbb9'},
 {id:'persistent',label:'Persistent reference',baseRateDay:.001,colour:'#b5a0ee'},
]as const;
export function validateBiodegradation(raw:unknown):BiodegradationInputs{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new TypeError('Explicit carbon investigation controls required');
 const r=raw as BiodegradationInputs;
 for(const[key,min,max]of[['initialCarbonMg',0,20],['days',0,60],['activity',0,1],['fragmentDay',0,.3],['biomassYield',0,.6],['turnoverDay',0,.08],['capture',.5,1],['blankMgDay',0,.2]]as const)
  if(typeof r[key]!=='number'||!Number.isFinite(r[key])||r[key]<min||r[key]>max)throw new RangeError(key);
 return{initialCarbonMg:r.initialCarbonMg,days:r.days,activity:r.activity,fragmentDay:r.fragmentDay,biomassYield:r.biomassYield,turnoverDay:r.turnoverDay,capture:r.capture,blankMgDay:r.blankMgDay};
}
/** Integral exp(-k*s) exp(-d*(t-s)) ds, stable at k=d and
 * for either rate ordering; no subtraction of nearly equal exponentials. */
export function carbonConvolution(k:number,d:number,t:number){
 if(![k,d,t].every(n=>Number.isFinite(n)&&n>=0))throw new RangeError('Nonnegative finite rates/time required');
 const gap=Math.abs(d-k);
 return Math.exp(-Math.min(k,d)*t)*(gap===0?t:-Math.expm1(-gap*t)/gap);
}
export function biodegradationState(raw:unknown){
 const q=validateBiodegradation(raw),c=q.initialCarbonMg,t=q.days,d=q.activity*q.turnoverDay;
 const lanes=biodegradationReferences.map(ref=>{
  const k=q.activity*ref.baseRateDay,survival=Math.exp(-k*t);
  const substrateMgC=c*survival,coarseMgC=c*Math.exp(-(k+q.fragmentDay)*t);
  const fineMgC=c*survival*(-Math.expm1(-q.fragmentDay*t));
  const consumedMgC=c*(-Math.expm1(-k*t));
  const convolutionDays=carbonConvolution(k,d,t);
  const biomassMgC=d===0?q.biomassYield*consumedMgC:q.biomassYield*k*c*convolutionDays;
  const respiredMgC=consumedMgC-biomassMgC;
  const co2Mg=respiredMgC*(44/12),theoreticalCo2Mg=c*(44/12);
  const netCapturedMg=q.capture*co2Mg,blankMg=q.blankMgDay*t,grossCapturedMg=netCapturedMg+blankMg;
  const uncapturedMg=(1-q.capture)*co2Mg;
  // Corrected sample account is evaluated before addition of the blank, so
  // a small positive sample is not erased by floating-point cancellation.
  const correctedCo2Mg=co2Mg;
  const mineralizedPercent=c===0?null:respiredMgC/c*100;
  const apparentCapturedPercent=c===0?null:netCapturedMg/theoreticalCo2Mg*100;
  const grossPercent=c===0?null:grossCapturedMg/theoreticalCo2Mg*100;
  const respirationMgCDay=(1-q.biomassYield)*k*substrateMgC+d*biomassMgC;
  const carbonAfterMgC=coarseMgC+fineMgC+biomassMgC+respiredMgC;
  return{...ref,kDay:k,dDay:d,convolutionDays,substrateMgC,coarseMgC,fineMgC,consumedMgC,biomassMgC,respiredMgC,co2Mg,theoreticalCo2Mg,netCapturedMg,blankMg,grossCapturedMg,uncapturedMg,correctedCo2Mg,mineralizedPercent,apparentCapturedPercent,grossPercent,respirationMgCDay,carbonAfterMgC,carbonResidualMgC:carbonAfterMgC-c};
 });
 return{inputs:q,lanes,
  scope:'Illustrative aerobic carbon compartments under fixed conditions and nonlimiting oxygen/nutrients, not measured product lifetimes or an OECD/compostability test. Coarse and fine substrate have the same selected biological uptake rate: fragmentation alone changes size accounts, not mineralization. New biomass is carbon retained in organisms, not CO₂. Capture efficiency is known model input; blank correction alone cannot infer it. Approximate classroom molar masses C=12 and CO₂=44 are used. No lag, adaptation, size-dependent biological kinetics, dissolved inorganic carbon, sorption, anaerobic products or real trap chemistry is predicted.'};
}
