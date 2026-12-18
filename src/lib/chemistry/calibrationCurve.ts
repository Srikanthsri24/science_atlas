/** Original virtual colorimeter. Concentrations µmol/L; path cm; absorptivity L mol⁻¹ cm⁻¹. */
export interface CalibrationInputs {
  pathCm:number; absorptivity:number; backgroundA:number; curvature:number;
  readingOffsetA:number; unknownMicroM:number; dilution:number; seconds:number;
}
export const defaultCalibration:CalibrationInputs={pathCm:1,absorptivity:8000,backgroundA:.03,curvature:0,readingOffsetA:0,unknownMicroM:64,dilution:1,seconds:0};
const bounds={pathCm:[.5,1.5],absorptivity:[4000,10000],backgroundA:[0,.15],curvature:[0,.2],readingOffsetA:[0,.01],unknownMicroM:[0,180],dilution:[1,4],seconds:[0,240]}as const;
export function validateCalibration(raw:CalibrationInputs):CalibrationInputs {
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new RangeError('Invalid calibration preparation');
  const q={}as CalibrationInputs;
  for(const k of Object.keys(bounds)as(keyof CalibrationInputs)[]){const v=raw[k],[a,b]=bounds[k];if(typeof v!=='number'||!Number.isFinite(v)||v<a||v>b)throw new RangeError(`${k} outside finite calibration range`);q[k]=v}
  return q;
}
export interface CalibrationPoint {c:number;a:number}
export function fitCalibration(points:CalibrationPoint[]) {
  if(!Array.isArray(points)||points.length<3||points.length>100||points.some(p=>!p||!Number.isFinite(p.c)||!Number.isFinite(p.a)))throw new RangeError('At least three finite paired standards required');
  const n=points.length,meanC=points.reduce((s,p)=>s+p.c,0)/n,meanA=points.reduce((s,p)=>s+p.a,0)/n;
  const sxx=points.reduce((s,p)=>s+(p.c-meanC)**2,0),sxy=points.reduce((s,p)=>s+(p.c-meanC)*(p.a-meanA),0);
  if(sxx===0)throw new RangeError('Standards must span concentration');
  const slope=sxy/sxx,intercept=meanA-slope*meanC,residuals=points.map(p=>p.a-(intercept+slope*p.c)),sse=residuals.reduce((s,e)=>s+e*e,0),sst=points.reduce((s,p)=>s+(p.a-meanA)**2,0);
  return{n,meanC,meanA,sxx,sxy,slope,intercept,residuals,sse,sst,rSquared:sst===0?null:1-sse/sst,residualStd:Math.sqrt(sse/(n-2)),invertible:Math.abs(slope)>1e-12};
}
const offsets=[0,-1,.5,1,-.5,0];
export function calibrationResponse(q:CalibrationInputs,c:number,offsetMultiplier=0){
  validateCalibration(q);if(!Number.isFinite(c)||c<0||c>180)throw new RangeError('Concentration outside response model');if(!Number.isFinite(offsetMultiplier)||Math.abs(offsetMultiplier)>1)throw new RangeError('Invalid deterministic offset');
  const molL=c*1e-6,analyteA=q.absorptivity*q.pathCm*molL+q.curvature*(c/100)**2,rawA=q.backgroundA+analyteA+q.readingOffsetA*offsetMultiplier;
  const blankTransmission=10**(-q.backgroundA),transmission=10**(-rawA);
  // Optical response is kept positive over allowed preparations; offsets are chosen per reading.
  return{molL,analyteA,rawA,blankTransmission,transmission,correctedA:Math.log10(blankTransmission/transmission)};
}
export function calibrationState(raw:CalibrationInputs=defaultCalibration){
  const q=validateCalibration(raw),standards=[0,20,40,60,80,100].map((c,i)=>{const response=calibrationResponse(q,c,offsets[i]);return{index:i,c,stockMicroM:100,aliquotMl:i*2,finalMl:10,solventMl:10-i*2,readAt:30+i*18,response,a:response.correctedA,released:q.seconds>=30+i*18}}),fit=fitCalibration(standards),sampleMicroM=q.unknownMicroM/q.dilution,unknown=calibrationResponse(q,sampleMicroM,.25),estimateMicroM=fit.invertible?(unknown.correctedA-fit.intercept)/fit.slope:null,originalEstimateMicroM=estimateMicroM===null?null:estimateMicroM*q.dilution,insideRange=estimateMicroM!==null&&estimateMicroM>=-1e-10&&estimateMicroM<=100+1e-10,fitReleased=q.seconds>=135,unknownReleased=q.seconds>=165;
  const slotX=(i:number)=>-3.6+i*1.2;
  // Moving cuvette rack passes each standard then U through the stationary beam. It settles before reading.
  const transition=Math.max(0,Math.min(6,(q.seconds-30)/18)),from=Math.floor(transition),u=Math.min(1,(transition-from)*3),ease=u*u*(3-2*u),rackPosition=-(slotX(from)+(slotX(Math.min(6,from+1))-slotX(from))*ease),selectedIndex=Math.min(6,Math.round(from+ease));
  const phase=q.seconds<12?'Prepare standards by dilution':q.seconds<135?'Measure the blank and six known standards':q.seconds<165?'Fit response against known concentration':q.seconds<195?'Measure the diluted unknown and interpolate':'Apply dilution factor and evaluate the result';
  return{inputs:q,standards,fit,sampleMicroM,unknown,estimateMicroM,originalEstimateMicroM,insideRange,fitReleased,unknownReleased,releasedEstimateMicroM:fitReleased&&unknownReleased&&insideRange?originalEstimateMicroM:null,extrapolation:fitReleased&&unknownReleased&&!insideRange,selectedIndex,rackPosition,phase,
    modelBiasMicroM:originalEstimateMicroM===null?null:originalEstimateMicroM-q.unknownMicroM,
    scope:'Original ideal single-wavelength colorimeter, not a measured property of any named chemical. Standards use chosen 100 µmol/L stock and additive ideal dilution to 10 mL. A = εlc + chosen quadratic departure; common background absorbance is removed by log10(Tblank/Tsample). Specified reading offsets are deterministic teaching perturbations, not random trials or calibrated instrument uncertainty. The blank is included in ordinary least squares with a free intercept; do not force the line through zero. Fit absorbance on known concentration and invert the fitted relation. Unknown readings use the same path, background and response law. A result outside the 0–100 µmol/L standard range requires another dilution and is not released as a supported concentration. High R² alone does not prove linearity, accuracy or method validity; inspect residuals and curvature. No wavelength spectrum, stray light, scattering, cuvette reflection, detector dynamics, volumetric uncertainty or statistical prediction interval is solved. Beam glyphs are qualitative paths, not photon counts or light-speed motion. Teaching seconds stage preparation and reading, not chemical reaction time. Academic placement remains editorial pending official board mapping.'};
}
