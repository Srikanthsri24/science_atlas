/** CL-0139: first-order density uncertainty with a shared length zero correction.
 * Requested nominal indications are rounded to the selected display increment; no hidden true specimen or certified accuracy.
 */
export interface RegularSolidInputs {
 lengthMm:number;widthMm:number;heightMm:number;zeroMm:number;zeroStandardMm:number;
 lengthStepMm:number;loadedG:number;emptyG:number;massStepG:number;massCalibrationG:number;
}
export const defaultRegularSolid:RegularSolidInputs={lengthMm:40.2,widthMm:25.2,heightMm:15.2,zeroMm:.2,zeroStandardMm:.03,lengthStepMm:.1,loadedG:121.35,emptyG:1.35,massStepG:.01,massCalibrationG:.02};
export function validateRegularSolid(raw:unknown):RegularSolidInputs{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new RangeError('A preparation object is required');
 const r=raw as Record<string,unknown>,q={} as RegularSolidInputs;
 for(const [key,lo,hi]of [['lengthMm',10,80],['widthMm',10,80],['heightMm',10,80],['zeroMm',-.5,.5],['zeroStandardMm',0,.1],['loadedG',10,2000],['emptyG',-2,2],['massCalibrationG',0,.1]]as const){let v=r[key];if(typeof v!=='number'||!Number.isFinite(v)||v<lo||v>hi)throw new RangeError(`${key} outside ${lo}–${hi}`);q[key]=v;}
 for(const [key,steps]of [['lengthStepMm',[.01,.1,1]],['massStepG',[.001,.01,.1,1]]]as const){let v=r[key];if(typeof v!=='number'||!steps.some(step=>step===v))throw new RangeError(`Unsupported ${key}`);q[key]=v;}
 return q;
}
export function regularSolidState(raw:RegularSolidInputs=defaultRegularSolid){
 const q=validateRegularSolid(raw),round=(v:number,step:number)=>Number((Math.sign(v)*Math.floor(Math.abs(v)/step+.5+1e-12)*step).toFixed(3))||0;
 const indications=[q.lengthMm,q.widthMm,q.heightMm].map(v=>round(v,q.lengthStepMm)),loadedIndicationG=round(q.loadedG,q.massStepG),emptyIndicationG=round(q.emptyG,q.massStepG),dimensions=indications.map(v=>v-q.zeroMm),massG=loadedIndicationG-emptyIndicationG;
 const volumeMm3=dimensions.reduce((a,b)=>a*b,1),volumeCm3=volumeMm3/1000,densityGcm3=massG/volumeCm3;
 const lengthVariance=q.lengthStepMm*q.lengthStepMm/12,zeroVariance=q.zeroStandardMm*q.zeroStandardMm;
 const massQuantVariance=q.massStepG*q.massStepG/6,massVariance=massQuantVariance+q.massCalibrationG*q.massCalibrationG;
 const dimensionSensitivities=dimensions.map(x=>-densityGcm3/x),zeroSensitivity=densityGcm3*dimensions.reduce((s,x)=>s+1/x,0),massSensitivity=1/volumeCm3;
 const contributions=[{key:'massResolution',label:'Loaded and empty display rounding',variance:massSensitivity**2*massQuantVariance},{key:'massCalibration',label:'Mass calibration standard uncertainty',variance:massSensitivity**2*q.massCalibrationG**2},...dimensionSensitivities.map((s,i)=>({key:['length','width','height'][i],label:['Length display rounding','Width display rounding','Height display rounding'][i],variance:s*s*lengthVariance})),{key:'commonZero',label:'Shared length zero correction',variance:zeroSensitivity*zeroSensitivity*zeroVariance}];
 const variance=contributions.reduce((s,x)=>s+x.variance,0),standardDensity=Math.sqrt(variance),expandedDensity=2*standardDensity;
 const relativeVolumeVariance=lengthVariance*dimensions.reduce((s,x)=>s+1/(x*x),0)+zeroVariance*dimensions.reduce((s,x)=>s+1/x,0)**2;
 return{inputs:q,indications,loadedIndicationG,emptyIndicationG,dimensions,massG,volumeMm3,volumeCm3,densityGcm3,densityKgm3:densityGcm3*1000,lengthVariance,zeroVariance,massQuantVariance,massVariance,massStandardG:Math.sqrt(massVariance),dimensionSensitivities,zeroSensitivity,massSensitivity,contributions:contributions.map(c=>({...c,fraction:variance===0?0:c.variance/variance})),variance,standardDensity,expandedDensity,relativeStandard:standardDensity/densityGcm3,volumeStandardCm3:volumeCm3*Math.sqrt(relativeVolumeVariance),lengthCovarianceMm2:zeroVariance,coverageFactor:2,
 scope:'Rectangular solid with mutually perpendicular faces and uniform estimated dimensions. Corrected lengths subtract one shared zero indication; corrected mass subtracts an independently read empty indication. Display-rounding errors are selected independent rectangular distributions of width one display step; each has standard uncertainty step/√12. Loaded-minus-empty mass has two independent rounding contributions. The supplied mass-calibration standard uncertainty is independent of those contributions. The shared length-zero standard uncertainty is correlated across all three dimensions and enters once through the combined sensitivity. Resolution alone is not instrument accuracy. Shape defects, temperature expansion, alignment, jaw force, drift and other calibration components are omitted. First-order propagation is an approximation, not a guaranteed bound. Expanded uncertainty uses a chosen k=2 without an automatic 95% coverage claim. Requested nominal indications are rounded half away from zero to the selected display increment; only displayed values enter calculations. These are simulated educational indications, not independent measurements or hidden true values. Animation stages a measurement procedure; motion is not instrument-response physics.'};
}
export type SolidAxis='length'|'width'|'height'|'mass'|'budget';
/** Two significant digits in U; density rounded to the same decimal place.
 * Full precision remains available in the observation and substitution tables.
 */
export function regularSolidResult(raw:RegularSolidInputs=defaultRegularSolid){const s=regularSolidState(raw),u=Number(s.expandedDensity.toPrecision(2)),decimals=1-Math.floor(Math.log10(u)),scale=10**decimals,density=Math.round(s.densityGcm3*scale)/scale;return`${density.toFixed(Math.max(0,decimals))} ± ${u.toFixed(Math.max(0,decimals))} g/cm³ (k=2)`;}
export function regularSolidGuide(seconds:number){
 if(!Number.isFinite(seconds)||seconds<0||seconds>180)throw new RangeError('Guide must be 0–180 seconds');
 const part=Math.min(5,Math.floor(seconds/30)),local=seconds-part*30,axis:SolidAxis=(['length','width','height','mass','budget','budget']as const)[part];
 const contact=part<3?Math.min(1,Math.max(0,(local-4)/16)):1;
 const captions=[
 'Check zero before measuring length. Close the external jaws gently against opposite parallel faces; record the indication and subtract the shared zero correction.',
 'Reorient the same specimen to measure width. The same uncertain zero correction affects this dimension too; it is not a new independent correction.',
 'Measure height between the remaining parallel faces. Three corrected dimensions give the rectangular volume; alignment and shape defects remain limitations.',
 'Record empty and loaded balance indications. Subtract them to estimate specimen mass; both independently rounded indications contribute uncertainty.',
 'Calculate volume and density with units. Inspect the uncertainty budget: the shared zero term uses the sum of all three sensitivities before squaring.',
 'Report density, combined standard uncertainty and chosen k=2 expanded uncertainty. A small spread or fine display does not certify accuracy or guarantee 95% coverage.'
 ];
 return{seconds,axis,contact,stage:part,caption:captions[part],massLoad:part===3?Math.min(1,Math.max(0,(local-5)/12)):part>3?1:0};
}
