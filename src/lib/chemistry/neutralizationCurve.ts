/** CL-0174: ideal strong monoprotic acid / monobasic strong base at 25°C.
 * Complete dissociation, additive volumes, unit activity coefficients, Kw=1e-14.
 * Predetermined coarse/fine addition is a teaching schedule, not a kinetic law.
 * Released virtual 0.05 mL aliquots take 0.45 teaching seconds to arrive.
 * Their enlarged rendering must not claim a calibrated droplet diameter.
 */
export interface CurveInputs {
 direction:'base-into-acid'|'acid-into-base';sampleMl:number;sampleMolL:number;
 titrantMolL:number;initialReadingMl:number;plannedMl:number;fineCentreMl:number;
 fineHalfWidthMl:number;seconds:number;
}
export const curveReference={kw:1e-14,temperatureC:25,buretteCapacityMl:50,aliquotMl:.05,flightS:.45,durationS:240}as const;
export const defaultCurve:CurveInputs={direction:'base-into-acid',sampleMl:25,sampleMolL:.1,titrantMolL:.1,initialReadingMl:0,plannedMl:40,fineCentreMl:25,fineHalfWidthMl:2,seconds:0};
/** Arithmetic comparison guard, not instrument uncertainty or a pH rounding rule. */
const sameAmount=(a:number,b:number)=>Math.abs(a-b)<=32*Number.EPSILON*Math.max(Math.abs(a),Math.abs(b));
export function validateCurve(raw:CurveInputs):CurveInputs{
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||!['base-into-acid','acid-into-base'].includes(raw.direction))throw new RangeError('Invalid titration direction');
 const limits={sampleMl:[10,30],sampleMolL:[0,.1],titrantMolL:[0,.1],initialReadingMl:[0,10],plannedMl:[0,40],fineCentreMl:[0,40],fineHalfWidthMl:[.1,5],seconds:[0,240]}as const;
 const result={direction:raw.direction}as CurveInputs;
 for(const key of Object.keys(limits)as(keyof typeof limits)[]){const v=raw[key],[lo,hi]=limits[key];if(typeof v!=='number'||!Number.isFinite(v)||v<lo||v>hi)throw new RangeError(`Invalid ${key}`);result[key]=v;}
 return result;
}
export function curveAtVolume(raw:CurveInputs,arrivedMl:number){
 const inputs=validateCurve(raw);
 if(!Number.isFinite(arrivedMl)||arrivedMl<0||arrivedMl>inputs.plannedMl)throw new RangeError('Arrived volume outside preparation');
 const sampleMol=inputs.sampleMl*inputs.sampleMolL/1000,titrantMol=arrivedMl*inputs.titrantMolL/1000;
 const volumeL=(inputs.sampleMl+arrivedMl)/1000;
 const acidMol=inputs.direction==='base-into-acid'?sampleMol:titrantMol;
 const baseMol=inputs.direction==='base-into-acid'?titrantMol:sampleMol;
 const chlorideMolL=acidMol/volumeL,sodiumMolL=baseMol/volumeL;
 const chargeDifferenceMolL=(acidMol-baseMol)/volumeL;
 const discriminant=Math.hypot(chargeDifferenceMolL,2*Math.sqrt(curveReference.kw));
 const hydrogenMolL=chargeDifferenceMolL>=0?(chargeDifferenceMolL+discriminant)/2:2*curveReference.kw/(discriminant-chargeDifferenceMolL);
 const hydroxideMolL=curveReference.kw/hydrogenMolL,pH=-Math.log10(hydrogenMolL),pOH=-Math.log10(hydroxideMolL);
 const predictedEquivalenceMl=sampleMol>0&&inputs.titrantMolL>0?sampleMol/inputs.titrantMolL*1000:null;
 const neutralizedMol=Math.min(acidMol,baseMol);
 const availableTitrantMol=inputs.plannedMl*inputs.titrantMolL/1000;
 return{inputs,arrivedMl,volumeL,sampleMol,titrantMol,acidMol,baseMol,neutralizedMol,acidExcessMol:Math.max(0,acidMol-baseMol),baseExcessMol:Math.max(0,baseMol-acidMol),chlorideMolL,sodiumMolL,chargeDifferenceMolL,hydrogenMolL,hydroxideMolL,pH,pOH,predictedEquivalenceMl,equivalenceWithinPlan:predictedEquivalenceMl!==null&&(sampleMol<=availableTitrantMol||sameAmount(sampleMol,availableTitrantMol)),chargeResidualMolL:hydrogenMolL+sodiumMolL-hydroxideMolL-chlorideMolL,waterProduct:hydrogenMolL*hydroxideMolL};
}
/** Programmed cumulative target; no observation-based feedback is assumed. */
export function programmedVolume(raw:CurveInputs,seconds=raw.seconds){
 const p=validateCurve(raw);if(!Number.isFinite(seconds))throw new RangeError('Invalid programme position');
 const start=Math.max(0,Math.min(p.plannedMl,p.fineCentreMl-p.fineHalfWidthMl));
 const end=Math.max(start,Math.min(p.plannedMl,p.fineCentreMl+p.fineHalfWidthMl));
 if(seconds<=30)return 0;
 if(seconds<90)return start*(seconds-30)/60;
 if(seconds<180)return start+(end-start)*(seconds-90)/90;
 if(seconds<210)return end+(p.plannedMl-end)*(seconds-180)/30;
 return p.plannedMl;
}
function parcelVolume(target:number,planned:number){
 if(target>=planned)return planned;
 // A tiny rounding guard settles exact virtual aliquot boundaries; not precision.
 return Math.min(planned,Math.floor(target/curveReference.aliquotMl+32*Number.EPSILON*Math.max(1,target/curveReference.aliquotMl))*curveReference.aliquotMl);
}
function releaseTime(p:CurveInputs,cumulative:number){
 const start=Math.max(0,Math.min(p.plannedMl,p.fineCentreMl-p.fineHalfWidthMl)),end=Math.max(start,Math.min(p.plannedMl,p.fineCentreMl+p.fineHalfWidthMl));
 if(cumulative<=start&&start>0)return 30+60*cumulative/start;
 if(cumulative<=end&&end>start)return 90+90*(cumulative-start)/(end-start);
 return end<p.plannedMl?180+30*(cumulative-end)/(p.plannedMl-end):180;
}
export function neutralizationCurve(raw:CurveInputs){
 const inputs=validateCurve(raw),releasedMl=parcelVolume(programmedVolume(inputs),inputs.plannedMl),arrivedMl=parcelVolume(programmedVolume(inputs,inputs.seconds-curveReference.flightS),inputs.plannedMl);
 const inFlightMl=Math.max(0,releasedMl-arrivedMl),readingMl=inputs.initialReadingMl+releasedMl;
 const droplets:{id:number;volumeMl:number;fraction:number}[]=[];
 const total=Math.ceil(inputs.plannedMl/curveReference.aliquotMl);
 for(let i=Math.floor(arrivedMl/curveReference.aliquotMl);i<total;i++){
  const previous=i*curveReference.aliquotMl,cumulative=Math.min(inputs.plannedMl,(i+1)*curveReference.aliquotMl);
  if(cumulative>releasedMl+1e-12)break;
  const fraction=(inputs.seconds-releaseTime(inputs,cumulative))/curveReference.flightS;
  if(fraction>=-1e-10&&fraction<1)droplets.push({id:i,volumeMl:cumulative-previous,fraction:Math.max(0,fraction)});
 }
 const q=curveAtVolume(inputs,arrivedMl);
 return{...q,releasedMl,inFlightMl,readingMl,buretteRemainingMl:curveReference.buretteCapacityMl-readingMl,initialBuretteStockMl:curveReference.buretteCapacityMl-inputs.initialReadingMl,volumeResidualMl:releasedMl-arrivedMl-inFlightMl,droplets,programmeComplete:inputs.seconds>=210+curveReference.flightS};
}
/** Inference uses supplied observation volumes, not the predicted equivalence.
 * This ideal model has no instrument noise, but a coarse observation bracket
 * is still a finite resolution interval and its midpoint is only an estimate.
 */
export function observedEquivalence(raw:CurveInputs,observedVolumes:number[]){
 const p=validateCurve(raw);const points=[...new Set(observedVolumes)].sort((a,b)=>a-b).map(v=>curveAtVolume(p,v));
 if(p.sampleMolL===0||p.titrantMolL===0)return{status:'unsupported control' as const,lowMl:null,highMl:null,estimateMl:null,inferredSampleMolL:null};
 const exact=points.find(q=>sameAmount(q.acidMol,q.baseMol));
 if(exact)return{status:'observed neutral point' as const,lowMl:exact.arrivedMl,highMl:exact.arrivedMl,estimateMl:exact.arrivedMl,inferredSampleMolL:p.titrantMolL*exact.arrivedMl/p.sampleMl};
 let best:{a:typeof points[number];b:typeof points[number];slope:number}|null=null;
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];if((a.pH-7)*(b.pH-7)>=0)continue;const slope=Math.abs(b.pH-a.pH)/(b.arrivedMl-a.arrivedMl);if(!best||slope>best.slope)best={a,b,slope};}
 if(!best)return{status:'not bracketed' as const,lowMl:null,highMl:null,estimateMl:null,inferredSampleMolL:null};
 const estimateMl=(best.a.arrivedMl+best.b.arrivedMl)/2;
 return{status:'finite observation bracket' as const,lowMl:best.a.arrivedMl,highMl:best.b.arrivedMl,estimateMl,inferredSampleMolL:p.titrantMolL*estimateMl/p.sampleMl};
}
