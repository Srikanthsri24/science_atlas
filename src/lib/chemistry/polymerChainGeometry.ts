import{defaultPolymerChain,polymerChainState,validatePolymerChain,type PolymerChainInputs}from './polymerChain';
import{createPolymerTrajectory,samplePolymerTrajectory,type PolymerTrajectory,type PolymerVector}from './polymerChainMotion';
export interface PolymerComparison{reference:PolymerTrajectory;selected:PolymerTrajectory;horizonNs:number;radiusNm:number;beadRadiusNm:number;centreProjectionRadiusNm:number}
/** Build once per preparation/window, not once per animation tick. Both panels use nm. */
export function createPolymerComparison(raw:PolymerChainInputs,referenceCount=10,horizonNs?:number,sampleCount=720):PolymerComparison{
 const q={...validatePolymerChain(raw),elapsedNs:0},referenceQ=validatePolymerChain({...q,beadCount:referenceCount});
 const a=polymerChainState(referenceQ),b=polymerChainState(q),horizon=horizonNs??5*Math.max(a.amplitudeTauNs,b.amplitudeTauNs);
 const reference=createPolymerTrajectory(referenceQ,horizon,sampleCount),selected=createPolymerTrajectory(q,horizon,sampleCount),beadRadiusNm=.12*q.segmentNm;
 let radiusNm=Math.max(Math.sqrt(a.meanRg2Nm2),Math.sqrt(b.meanRg2Nm2));
 for(const trajectory of [reference,selected])for(const frame of trajectory.frames)for(let j=0;j<trajectory.preparation.beadCount;j++)radiusNm=Math.max(radiusNm,Math.hypot(frame.relativeNm[j*3],frame.relativeNm[j*3+1],frame.relativeNm[j*3+2]));
 radiusNm+=beadRadiusNm;
 let centreProjectionRadiusNm=0;
 for(const trajectory of [reference,selected]){for(const f of trajectory.frames)centreProjectionRadiusNm=Math.max(centreProjectionRadiusNm,Math.hypot(f.centreNm[0],f.centreNm[1]));centreProjectionRadiusNm=Math.max(centreProjectionRadiusNm,Math.sqrt(polymerChainState({...trajectory.preparation,elapsedNs:horizon}).centreMsd2DNm2));}
 return{reference,selected,horizonNs:horizon,radiusNm,beadRadiusNm,centreProjectionRadiusNm};
}
export function polymerComparisonGeometry(pair:PolymerComparison,timeNs:number,portrait=false,interpolate=false){
 const radius=pair.radiusNm;
 const panels=[pair.reference,pair.selected].map((trajectory,i)=>{
  const sample=samplePolymerTrajectory(trajectory,timeNs,interpolate),stored=samplePolymerTrajectory(trajectory,timeNs),offset:PolymerVector=portrait?[0,(i===0?1:-1)*1.55*radius,0]:[(i===0?-1:1)*1.55*radius,0,0];
  const points=Array.from({length:trajectory.preparation.beadCount},(_,j)=>[offset[0]+sample.relativeNm[j*3],offset[1]+sample.relativeNm[j*3+1],sample.relativeNm[j*3+2]]as PolymerVector);
  const state=polymerChainState({...trajectory.preparation,elapsedNs:sample.timeNs});
  const centreTrail=trajectory.frames.slice(0,stored.sampleIndex+1).map(f=>({timeNs:f.timeNs,position:[...f.centreNm]as PolymerVector,displacement2Nm2:f.sampleCentreDisplacement2Nm2}));
  return{id:i===0?'reference':'selected',title:i===0?'Reference chain':'Selected chain',trajectory,sample,stored,offset,points,state,centreTrail,colour:i===0?'#6acbd9':'#b99afa'};
 });
 const bounds={min:(portrait?[-1.65*radius,-3.35*radius,-1.3*radius]:[-3.15*radius,-1.65*radius,-1.3*radius])as PolymerVector,max:(portrait?[1.65*radius,3.35*radius,1.3*radius]:[3.15*radius,1.65*radius,1.3*radius])as PolymerVector};
 return{panels,radiusNm:radius,beadRadiusNm:pair.beadRadiusNm,centreProjectionRadiusNm:pair.centreProjectionRadiusNm,bounds,portrait,timeNs,
  scope:'Both microscopic panels use the same nm scale and follow their own chain centre of mass. Main-panel motion is internal conformation; centre translation is shown separately as a displacement trajectory. Camera bounds contain every stored bead and the straight interpolation between endpoints; no sample coordinates are clipped, wrapped or stretched to fit. Bead radii are qualitative statistical-unit markers, not atomic radii. An optional RMS-size circle/sphere is an ensemble size indicator, not a container or an impenetrable boundary. Same seed enables a matched-count reproducibility control; different bead counts do not share identical physical noise histories. Stored samples and interpolated drawing positions are labelled separately.'};
}
export const polymerChainGuideDuration=180;
export function polymerChainGuide(seconds:number){
 if(!Number.isFinite(seconds)||seconds<0||seconds>180)throw new RangeError('Guide time0–180seconds required');
 const preparation={...defaultPolymerChain,beadCount:40},referenceCount=10,horizonNs=5*polymerChainState(preparation).amplitudeTauNs;
 const elapsedNs=seconds<15?0:(seconds-15)/165*horizonNs;
 const caption=seconds<15?'Compare 10 and 40 statistical beads at the same segment size, temperature and bead friction. These are coarse-grained units, not necessarily chemical repeat units.':seconds<60?'Release the first-mode perturbation. The shorter reference has a shorter conformational relaxation time; individual chains still fluctuate thermally.':seconds<100?'Compare one sampled coil with its ensemble prediction. Longer chains have a larger expected coil size; one noisy snapshot need not preserve that ordering.':seconds<145?'The main view follows each centre of mass. Inspect the separate Brownian displacement trace and the ensemble MSD prediction; a projected trace is not the full three-dimensional displacement.':'Read the first-mode mean decay, centre diffusion and finite coil statistics separately. This selected ideal-chain reference does not predict universal strength, melting or real-polymer viscosity.';
 return{seconds,inputs:{...preparation,elapsedNs},referenceCount,horizonNs,caption};
}
