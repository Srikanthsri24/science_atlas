/** CL-0135: original isothermal, small-strain reference comparison.
 * Maxwell terminal liquid versus an equilibrium spring in parallel with a Maxwell
 * arm (standard linear solid). No atomistic/curing/glass-transition prediction. */
export interface PolymerNetworkInputs{armModulusMPa:number;networkModulusMPa:number;viscosityRefMPaS:number;activationKJMol:number;temperatureK:number;stressKPa:number;holdSeconds:number;elapsedSeconds:number;gaugeLengthMm:number;areaMm2:number}
export const defaultPolymerNetwork:PolymerNetworkInputs={armModulusMPa:1,networkModulusMPa:.5,viscosityRefMPaS:100,activationKJMol:30,temperatureK:333,stressKPa:.8,holdSeconds:180,elapsedSeconds:0,gaugeLengthMm:50,areaMm2:10};
export const polymerNetworkGasConstant=8.31446261815324;
export const polymerNetworkReferenceTemperature=293.15;
export function validatePolymerNetwork(raw:unknown):PolymerNetworkInputs{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new TypeError('Network preparation required');
 const q=raw as Record<string,unknown>,ranges:Record<keyof PolymerNetworkInputs,[number,number]>={armModulusMPa:[.5,5],networkModulusMPa:[.1,2],viscosityRefMPaS:[100,10000],activationKJMol:[0,40],temperatureK:[293,353],stressKPa:[0,1],holdSeconds:[10,300],elapsedSeconds:[0,600],gaugeLengthMm:[20,100],areaMm2:[1,20]};
 for(const[key,[lo,hi]]of Object.entries(ranges))if(typeof q[key]!=='number'||!Number.isFinite(q[key])||(q[key]as number)<lo||(q[key]as number)>hi)throw new RangeError(`Invalid ${key}`);
 return Object.fromEntries(Object.keys(ranges).map(k=>[k,q[k]]))as unknown as PolymerNetworkInputs;
}
export function polymerNetworkState(raw:PolymerNetworkInputs){
 const inputs=validatePolymerNetwork(raw),q=inputs;
 const activationJMol=q.activationKJMol*1000,arrheniusExponent=activationJMol/polymerNetworkGasConstant*(1/q.temperatureK-1/polymerNetworkReferenceTemperature),viscosityMPaS=q.viscosityRefMPaS*Math.exp(arrheniusExponent);
 const stressMPa=q.stressKPa/1000,loaded=q.elapsedSeconds<q.holdSeconds,loadTimeSeconds=Math.min(q.elapsedSeconds,q.holdSeconds),recoverySeconds=Math.max(0,q.elapsedSeconds-q.holdSeconds),appliedStressMPa=loaded?stressMPa:0;
 const panels=([0,q.networkModulusMPa]as const).map((equilibriumModulusMPa,i)=>{
  const E=q.armModulusMPa,E0=E+equilibriumModulusMPa,initialStrain=stressMPa/E0;
  let strain:number,viscousStrain:number,armStressMPa:number,dissipationMPa:number,retardationSeconds:number|null;
  if(equilibriumModulusMPa===0){
   retardationSeconds=null;viscousStrain=stressMPa*loadTimeSeconds/viscosityMPaS;strain=(loaded?initialStrain:0)+viscousStrain;armStressMPa=appliedStressMPa;dissipationMPa=stressMPa*stressMPa*loadTimeSeconds/viscosityMPaS;
  }else{
   const eq=equilibriumModulusMPa,tau=viscosityMPaS*E0/(E*eq),loadedDecay=Math.exp(-loadTimeSeconds/tau),loadRise=-Math.expm1(-loadTimeSeconds/tau),recoveryDecay=Math.exp(-recoverySeconds/tau),a=stressMPa*E/E0;
   retardationSeconds=tau;
   viscousStrain=stressMPa/eq*loadRise*(loaded?1:recoveryDecay);
   strain=(appliedStressMPa+E*viscousStrain)/E0;
   armStressMPa=loaded?a*loadedDecay:-a*loadRise*recoveryDecay;
   dissipationMPa=a*a/viscosityMPaS*tau/2*(-Math.expm1(-2*loadTimeSeconds/tau)+(loaded?0:loadRise*loadRise*(-Math.expm1(-2*recoverySeconds/tau))));
  }
  const equilibriumStressMPa=equilibriumModulusMPa*strain,armElasticStrain=armStressMPa/E;
  const storedEnergyJm3=(armStressMPa*armStressMPa/(2*E)+equilibriumModulusMPa*strain*strain/2)*1e6;
  // External work includes the half-stress elastic impulse at loading/unloading.
  const delayedAtEnd=equilibriumModulusMPa===0?stressMPa*loadTimeSeconds/viscosityMPaS:stressMPa*E/(equilibriumModulusMPa*E0)*(-Math.expm1(-loadTimeSeconds/retardationSeconds!));
  const workJm3=(stressMPa*delayedAtEnd+(loaded?.5*stressMPa*initialStrain:0))*1e6;
  return{id:i===0?'terminal':'network',title:i===0?'Terminal Maxwell reference':'Cured-network reference',equilibriumModulusMPa,instantaneousModulusMPa:E0,retardationSeconds,maxwellRelaxationSeconds:viscosityMPaS/E,strain,viscousStrain,armElasticStrain,armStressMPa,equilibriumStressMPa,extensionMm:q.gaugeLengthMm*strain,currentLengthMm:q.gaugeLengthMm*(1+strain),storedEnergyJm3,dissipatedEnergyJm3:dissipationMPa*1e6,workJm3,energyResidualJm3:workJm3-storedEnergyJm3-dissipationMPa*1e6,stressResidualMPa:appliedStressMPa-armStressMPa-equilibriumStressMPa,compatibilityResidual:strain-armElasticStrain-viscousStrain};
 });
 return{inputs,activationJMol,arrheniusExponent,viscosityMPaS,stressMPa,loaded,loadTimeSeconds,recoverySeconds,appliedStressMPa,forceN:appliedStressMPa*q.areaMm2,panels,scope:'Selected isothermal linear-viscoelastic references, not calibrated named polymers. The network is already cured: heating does not remove permanent crosslinks. Both materials may soften and creep; curing, glass transition, crystallization, degradation, thermal expansion and atomistic dynamics are omitted. Thermoplastic elastomers and adaptable networks require other models. Changing preparation starts a fresh run. At unloading time the state is right-continuous; instantaneous elastic recovery is a stress-step idealization. Strain and extension are physical reference values; any visualization magnification must be explicit and equal for both panels.'};
}
