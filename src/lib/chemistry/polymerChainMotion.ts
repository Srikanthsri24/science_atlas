import{polymerChainState,polymerModeBasis,validatePolymerChain,type PolymerChainInputs}from './polymerChain';
export type PolymerVector=[number,number,number];
export interface PolymerFrame{timeNs:number;centreNm:PolymerVector;relativeNm:Float64Array;modesNm:Float64Array;sampleRe2Nm2:number;sampleRg2Nm2:number;sampleCentreDisplacement2Nm2:number}
export interface PolymerTrajectory{preparation:PolymerChainInputs;horizonNs:number;sampleCount:number;sampleStepNs:number;frames:readonly PolymerFrame[];scope:string}
/** Deterministic open-interval uniform variates and Box–Muller Cartesian normals. */
function normalGenerator(seed:number){
 // Mix adjacent user seeds before the recurrence so an ensemble of seed1,2,…
 // does not inherit a narrow/structured first-uniform distribution.
 let state=seed>>>0;state^=state>>>16;state=Math.imul(state,0x7feb352d);state^=state>>>15;state=Math.imul(state,0x846ca68b);state^=state>>>16;
 let spare:number|null=null;
 const uniform=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return(state+.5)/4294967296};
 return()=>{if(spare!==null){const result=spare;spare=null;return result}const radius=Math.sqrt(-2*Math.log(uniform())),angle=2*Math.PI*uniform();spare=radius*Math.sin(angle);return radius*Math.cos(angle)};
}
function frame(timeNs:number,centreNm:PolymerVector,modesNm:Float64Array,basis:Float64Array,n:number):PolymerFrame{
 const relativeNm=new Float64Array(n*3);
 for(let j=0;j<n;j++)for(let p=0;p<n-1;p++)for(let a=0;a<3;a++)relativeNm[j*3+a]+=basis[j*(n-1)+p]*modesNm[p*3+a];
 // Radius of gyration is computed about the arithmetic sample centroid.
 const mean:PolymerVector=[0,0,0];for(let j=0;j<n;j++)for(let a=0;a<3;a++)mean[a]+=relativeNm[j*3+a]/n;
 let sampleRg2Nm2=0,sampleRe2Nm2=0;
 for(let j=0;j<n;j++)for(let a=0;a<3;a++)sampleRg2Nm2+=(relativeNm[j*3+a]-mean[a])**2/n;
 for(let a=0;a<3;a++)sampleRe2Nm2+=(relativeNm[(n-1)*3+a]-relativeNm[a])**2;
 return{timeNs,centreNm:[...centreNm],relativeNm,modesNm:modesNm.slice(),sampleRe2Nm2,sampleRg2Nm2,sampleCentreDisplacement2Nm2:centreNm.reduce((sum,v)=>sum+v*v,0)};
}
/** Exact OU/Brownian updates at a finite, uniformly sampled set of model times.
 * No Euler spring integration, clipped displacements or viewport wrapping.
 */
export function createPolymerTrajectory(raw:PolymerChainInputs,horizonNs:number,sampleCount=720):PolymerTrajectory{
 const preparation={...validatePolymerChain(raw),elapsedNs:0};
 if(!Number.isFinite(horizonNs)||horizonNs<=0||horizonNs>100000||!Number.isInteger(sampleCount)||sampleCount<1||sampleCount>2000)throw new RangeError('Positive horizon≤100000ns and1–2000 sample intervals required');
 const s=polymerChainState(preparation),n=preparation.beadCount,normal=normalGenerator(preparation.seed),step=horizonNs/sampleCount;
 const basis=new Float64Array(n*(n-1));for(let j=0;j<n;j++)for(let p=1;p<n;p++)basis[j*(n-1)+p-1]=polymerModeBasis(n,p,j);
 const modes=new Float64Array((n-1)*3);
 s.modes.forEach((m,p)=>{for(let a=0;a<3;a++)modes[p*3+a]=Math.sqrt(m.variancePerAxisNm2)*normal()});
 modes[0]+=preparation.perturbationNm;
 const centre:PolymerVector=[0,0,0],frames:PolymerFrame[]=[frame(0,centre,modes,basis,n)];
 const update=s.modes.map(m=>({decay:Math.exp(-step/m.tauNs),sigma:Math.sqrt(m.variancePerAxisNm2*(-Math.expm1(-2*step/m.tauNs)))}));
 const centreSigma=Math.sqrt(2*s.diffusionNm2Ns*step);
 for(let i=1;i<=sampleCount;i++){
  update.forEach((m,p)=>{for(let a=0;a<3;a++)modes[p*3+a]=m.decay*modes[p*3+a]+m.sigma*normal()});
  for(let a=0;a<3;a++)centre[a]+=centreSigma*normal();
  frames.push(frame(i===sampleCount?horizonNs:i*step,centre,modes,basis,n));
 }
 return{preparation,horizonNs,sampleCount,sampleStepNs:step,frames,scope:'Seeded ideal Gaussian statistical-chain samples: internal modes use exact conditional Ornstein–Uhlenbeck updates; the centre uses independent Brownian increments. Samples include equilibrium thermal fluctuations plus a first-mode mean perturbation. Finite sample intervals can miss fast motion; exact updates prevent numerical instability but do not imply temporal resolution of every mode. Optional linear interpolation between stored samples is a schematic drawing path, not an additional exact stochastic observation. A single sample can differ substantially from ensemble expectations. Coordinates are nm with no viewport wrapping or artificial displacement clamp.'};
}
/** Default selects a stored sample at/before the requested time. Interpolation is
 * opt-in for drawing; return provenance prevents treating it as an exact sample.
 */
export function samplePolymerTrajectory(trajectory:PolymerTrajectory,timeNs:number,interpolate=false){
 if(!Number.isFinite(timeNs)||timeNs<0||timeNs>trajectory.horizonNs)throw new RangeError('Requested time must lie inside the trajectory');
 const last=trajectory.sampleCount;
 // Compare stored timestamps directly: dividing a rounded time by a rounded
 // interval can otherwise select the preceding frame at an exact sample time.
 let lo=0,hi=last;while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(trajectory.frames[mid].timeNs<=timeNs)lo=mid;else hi=mid-1;}
 const index=lo,a=trajectory.frames[index];
 const fraction=interpolate&&index<last?(timeNs-a.timeNs)/(trajectory.frames[index+1].timeNs-a.timeNs):0;
 if(fraction===0)return{...a,centreNm:[...a.centreNm]as PolymerVector,relativeNm:a.relativeNm.slice(),modesNm:a.modesNm.slice(),requestedTimeNs:timeNs,sampleIndex:index,interpolated:false};
 const b=trajectory.frames[index+1],mix=(x:number,y:number)=>x+(y-x)*fraction,n=trajectory.preparation.beadCount;
 const modes=Float64Array.from(a.modesNm,(x,i)=>mix(x,b.modesNm[i])),basis=new Float64Array(n*(n-1));
 for(let j=0;j<n;j++)for(let p=1;p<n;p++)basis[j*(n-1)+p-1]=polymerModeBasis(n,p,j);
 const result=frame(timeNs,a.centreNm.map((x,i)=>mix(x,b.centreNm[i]))as PolymerVector,modes,basis,n);
 return{...result,requestedTimeNs:timeNs,sampleIndex:index,interpolated:true};
}
