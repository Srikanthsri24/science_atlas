/** Original classical repulsive Coulomb solution, with an explicitly fixed point target. */
export interface RutherfordInputs{energyMeV:number;impactFm:number;seconds:number}
export type RutherfordPair=[number,number];
export const rutherfordConstants=Object.freeze({elementaryChargeC:1.602176634e-19,epsilon0Fm:8.8541878188e-12,atomicMassKg:1.66053906892e-27,alphaMassU:4.001506179129,targetZ:79,projectileZ:2,cutoffFm:2500});
export const defaultRutherfordInputs:Readonly<RutherfordInputs>=Object.freeze({energyMeV:5,impactFm:80,seconds:0});
export function validateRutherfordInputs(raw:RutherfordInputs):RutherfordInputs{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new RangeError('Rutherford conditions required');
 for(const[key,lo,hi]of[['energyMeV',1,8],['impactFm',-500,500],['seconds',0,240]]as const)if(typeof raw[key]!=='number'||!Number.isFinite(raw[key])||raw[key]<lo||raw[key]>hi)throw new RangeError('Invalid '+key);
 return{energyMeV:raw.energyMeV,impactFm:raw.impactFm,seconds:raw.seconds};
}
export function rutherfordImpactState(raw:RutherfordInputs=defaultRutherfordInputs){
 const q=validateRutherfordInputs(raw),c=rutherfordConstants,mass=c.alphaMassU*c.atomicMassKg,energy=q.energyMeV*1e6*c.elementaryChargeC,impact=q.impactFm*1e-15,k=1/(4*Math.PI*c.epsilon0Fm),coupling=k*c.projectileZ*c.targetZ*c.elementaryChargeC**2,vInfinity=Math.sqrt(2*energy/mass),a=coupling/(2*energy),beta=impact/a,eccentricity=Math.hypot(1,beta),cutoff=c.cutoffFm*1e-15;
 const hMax=Math.acosh((cutoff/a-1)/eccentricity),timeScale=a/vInfinity,timeAt=(h:number)=>timeScale*(eccentricity*Math.sinh(h)+h),halfTime=timeAt(hMax);
 const fraction=Math.min(1,Math.max(0,(q.seconds-40)/120)),relativeTime=(2*fraction-1)*halfTime;
 let h:number;
 if(fraction===0)h=-hMax;else if(fraction===1)h=hMax;else if(fraction===.5)h=0;else{let lo=-hMax,hi=hMax;for(let i=0;i<64;i++){const mid=(lo+hi)/2;if(timeAt(mid)<relativeTime)lo=mid;else hi=mid}h=(lo+hi)/2}
 const pointAt=(H:number)=>{const sh=Math.sinh(H),ch=Math.cosh(H),u=a*(eccentricity+ch),w=a*beta*sh,dt=timeScale*(eccentricity*ch+1),du=a*sh,dw=a*beta*ch;
  return{positionM:[(-u+beta*w)/eccentricity,(beta*u+w)/eccentricity]as RutherfordPair,velocityMS:[(-du+beta*dw)/(eccentricity*dt),(beta*du+dw)/(eccentricity*dt)]as RutherfordPair};};
 const point=pointAt(h),entry=pointAt(-hMax),exit=pointAt(hMax),r=Math.hypot(...point.positionM),speed=Math.hypot(...point.velocityMS),potential=coupling/r,kinetic=.5*mass*speed*speed,force:RutherfordPair=point.positionM.map(x=>coupling*x/r**3)as RutherfordPair;
 const launched=q.seconds>=40,detected=q.seconds>=160,inFlight=launched&&!detected,closest=a*(1+eccentricity),angle=q.impactFm===0?180:Math.sign(q.impactFm)*2*Math.atan2(a,Math.abs(impact))*180/Math.PI,exitAngle=Math.atan2(exit.velocityMS[1],exit.velocityMS[0])*180/Math.PI,angularMomentum=mass*(point.positionM[0]*point.velocityMS[1]-point.positionM[1]*point.velocityMS[0]),expectedAngular=-mass*impact*vInfinity;
 return{inputs:q,constants:{...c},massKg:mass,energyJ:energy,coulombConstant:k,couplingJm:coupling,vInfinityMS:vInfinity,aM:a,beta,eccentricity,h,hMax,timeScaleSeconds:timeScale,flightFraction:fraction,physicalElapsedSeconds:fraction*2*halfTime,totalFlightSeconds:2*halfTime,timeEquationResidualSeconds:timeAt(h)-relativeTime,
  ...point,radiusM:r,speedMS:speed,forceN:force,kineticEnergyJ:kinetic,potentialEnergyJ:potential,totalEnergyJ:kinetic+potential,energyResidualJ:kinetic+potential-energy,angularMomentumKgM2S:angularMomentum,expectedAngularMomentumKgM2S:expectedAngular,angularResidualKgM2S:angularMomentum-expectedAngular,
  entryPositionM:entry.positionM,entryVelocityMS:entry.velocityMS,exitPositionM:exit.positionM,exitVelocityMS:exit.velocityMS,closestApproachM:closest,asymptoticAngleDeg:angle,finiteExitAngleDeg:exitAngle,
  launched,inFlight,detected,sourceCount:launched?0:1,inFlightCount:inFlight?1:0,detectedCount:detected?1:0,renderVelocityMS:inFlight?point.velocityMS:[0,0]as RutherfordPair,renderForceN:inFlight?force:[0,0]as RutherfordPair,
  releasedClosestApproachM:q.seconds>=100?closest:null,releasedExitAngleDeg:detected?exitAngle:null,conclusionStage:q.seconds>=180,
  phase:q.seconds<30?'Define impact parameter from the incoming asymptote':q.seconds<40?'Compare asymptotic and finite entry energy':q.seconds<160?'Follow repulsion and kinetic–potential energy exchange':q.seconds<180?'Read the finite-boundary exit direction':'Compare finite evidence with the asymptotic prediction',
  scope:'Classical nonrelativistic repulsive point-Coulomb model for a +2 alpha projectile and a fixed +79 centre. The infinite-target-mass approximation excludes recoil and is not an exact finite-gold laboratory prediction. Fixed central constants; uncertainty is not propagated. Nuclear size, strong forces, electron screening, multiple scattering, foil energy loss and detector response are not modeled. The physical trajectory is cut at a fixed 2500 fm radius after an approach from infinity; its finite entry speed differs from the asymptotic speed. Impact parameter is the incoming asymptote offset, not closest approach or finite source height. Finite exit direction and asymptotic deflection are distinct quantities and need not have equal values. An enlarged marker has no literal nuclear radius. Educational time adaptively slows the physical interval; no radiological equipment or experiment is operated. Editorial class placement awaits official mapping.'};
}
