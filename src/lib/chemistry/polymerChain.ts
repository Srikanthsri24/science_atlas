/** Ideal open Gaussian statistical chain, independent local bead friction.
 * A bead is a coarse-grained statistical unit, NOT necessarily a chemical repeat unit.
 * Conformational mode-amplitude time is distinguished from quadratic-stress time.
 */
export interface PolymerChainInputs{
 beadCount:number;segmentNm:number;temperatureK:number;frictionKgS:number;
 elapsedNs:number;perturbationNm:number;seed:number;
}
export const polymerBoltzmann=1.380649e-23;
export const defaultPolymerChain:PolymerChainInputs={beadCount:20,segmentNm:1,temperatureK:298,frictionKgS:1e-11,elapsedNs:0,perturbationNm:5,seed:134};
export function validatePolymerChain(raw:unknown):PolymerChainInputs{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new TypeError('Explicit statistical-chain preparation required');
 const q=raw as PolymerChainInputs;
 for(const[key,min,max]of [['beadCount',2,60],['segmentNm',.5,2],['temperatureK',273,333],['frictionKgS',.5e-11,5e-11],['elapsedNs',0,100000],['perturbationNm',0,20],['seed',1,4294967295]]as const)
  if(typeof q[key]!=='number'||!Number.isFinite(q[key])||q[key]<min||q[key]>max)throw new RangeError(key);
 if(!Number.isInteger(q.beadCount)||!Number.isInteger(q.seed))throw new RangeError('Whole bead count and deterministic integer seed required');
 return{beadCount:q.beadCount,segmentNm:q.segmentNm,temperatureK:q.temperatureK,frictionKgS:q.frictionKgS,elapsedNs:q.elapsedNs,perturbationNm:q.perturbationNm,seed:q.seed};
}
export function polymerChainState(raw:unknown){
 const q=validatePolymerChain(raw),n=q.beadCount,b=q.segmentNm*1e-9,t=q.elapsedNs*1e-9;
 const thermalJ=polymerBoltzmann*q.temperatureK,springNPerM=3*thermalJ/(b*b),totalFrictionKgS=n*q.frictionKgS;
 const diffusionM2S=thermalJ/totalFrictionKgS,diffusionNm2Ns=diffusionM2S*1e9;
 const eigenvalue=4*Math.sin(Math.PI/(2*n))**2;
 const amplitudeTauS=q.frictionKgS/(springNPerM*eigenvalue),amplitudeTauNs=amplitudeTauS*1e9;
 const stressTauNs=amplitudeTauNs/2,decay=Math.exp(-q.elapsedNs/amplitudeTauNs);
 const modeMeanNm=q.perturbationNm*decay,modeMeanSquareNm2=modeMeanNm**2;
 const equilibriumRe2Nm2=(n-1)*q.segmentNm**2,equilibriumRg2Nm2=(n*n-1)*q.segmentNm**2/(6*n);
 const endpointModeDifference=-2*Math.sqrt(2/n)*Math.cos(Math.PI/(2*n));
 const meanRe2Nm2=equilibriumRe2Nm2+endpointModeDifference**2*modeMeanSquareNm2;
 const meanRg2Nm2=equilibriumRg2Nm2+modeMeanSquareNm2/n;
 const centreMsd3DNm2=6*diffusionNm2Ns*q.elapsedNs,centreMsd2DNm2=4*diffusionNm2Ns*q.elapsedNs;
 const modes=Array.from({length:n-1},(_,i)=>{const p=i+1,lambda=4*Math.sin(p*Math.PI/(2*n))**2,tauNs=q.frictionKgS/(springNPerM*lambda)*1e9;
  return{p,lambda,tauNs,stressTauNs:tauNs/2,variancePerAxisNm2:q.segmentNm**2/(3*lambda),decay:Math.exp(-q.elapsedNs/tauNs)};
 });
 return{inputs:q,segmentM:b,elapsedS:t,thermalJ,springNPerM,totalFrictionKgS,diffusionM2S,diffusionNm2Ns,eigenvalue,amplitudeTauS,amplitudeTauNs,stressTauNs,decay,modeMeanNm,modeMeanSquareNm2,equilibriumRe2Nm2,equilibriumRg2Nm2,endpointModeDifference,meanRe2Nm2,meanRg2Nm2,rmsEndNm:Math.sqrt(meanRe2Nm2),rmsGyrationNm:Math.sqrt(meanRg2Nm2),centreMsd3DNm2,centreMsd2DNm2,centreRms3DNm:Math.sqrt(centreMsd3DNm2),modes,
  scope:'Selected ideal open Gaussian statistical chain with local independent bead friction. Bead count is a statistical discretization, not automatically chemical degree of polymerization. Connectors have root-mean-square length b, not fixed chemical-bond length. Friction is an independently selected reference, not a measured solvent/temperature relation. No hydrodynamic coupling, excluded volume, entanglement, crosslinking, finite extension, bond breaking, melting, tensile strength or named-polymer calibration is predicted. The longest conformational amplitude time differs from the first-mode quadratic-stress time by a factor of two. Ensemble coil sizes and mean-square displacement are expectations, not guaranteed readings of one stochastic chain.'};
}
/** Orthonormal open-chain Laplacian mode at zero-based bead j. */
export function polymerModeBasis(beadCount:number,p:number,j:number):number{
 if(!Number.isInteger(beadCount)||beadCount<2||beadCount>60||!Number.isInteger(p)||p<0||p>=beadCount||!Number.isInteger(j)||j<0||j>=beadCount)throw new RangeError('Valid finite-chain mode and bead indices required');
 return(p===0?1/Math.sqrt(beadCount):Math.sqrt(2/beadCount)*Math.cos(p*Math.PI*(j+.5)/beadCount));
}
/** Exact conditional OU moments for one INTERNAL normalized Cartesian mode.
 * The p=0 translation mode is Brownian, and must not use this confined formula.
 */
export function polymerModeTransition(q:PolymerChainInputs,p:number,previousNm:number,deltaNs:number){
 const s=polymerChainState(q);
 if(!Number.isInteger(p)||p<1||p>=q.beadCount||!Number.isFinite(previousNm)||!Number.isFinite(deltaNs)||deltaNs<0||deltaNs>100000)throw new RangeError('Internal mode and finite step0–100000ns required');
 const mode=s.modes[p-1],decay=Math.exp(-deltaNs/mode.tauNs),varianceNm2=mode.variancePerAxisNm2*(-Math.expm1(-2*deltaNs/mode.tauNs));
 return{decay,meanNm:previousNm*decay,varianceNm2,standardDeviationNm:Math.sqrt(varianceNm2)};
}
