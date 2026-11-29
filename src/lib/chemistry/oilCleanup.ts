/** Original surface-only retention and ideal top-decantation reference.
 * These are selected classroom parameters, not named-oil/sorbent calibration. */
export interface OilCleanupInputs{
 waterMl:number;oilMl:number;sorbentG:number;capacityGG:number;rateMin:number;
 minutes:number;filmMlG:number;pickup:number;pourMl:number;
}
export const oilCleanupDensity={water:1,oil:.85}as const;
export const defaultOilCleanup:OilCleanupInputs={waterMl:100,oilMl:10,sorbentG:1,capacityGG:6,rateMin:.12,minutes:20,filmMlG:1,pickup:0,pourMl:0};
export function validateOilCleanup(raw:unknown):OilCleanupInputs{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new TypeError('Explicit oil-cleanup preparation required');
 const r=raw as OilCleanupInputs;
 for(const[key,min,max]of[['waterMl',50,150],['oilMl',0,30],['sorbentG',0,3],['capacityGG',0,10],['rateMin',0,.3],['minutes',0,30],['filmMlG',0,3],['pickup',0,1],['pourMl',0,180]]as const)
  if(typeof r[key]!=='number'||!Number.isFinite(r[key])||r[key]<min||r[key]>max)throw new RangeError(key);
 if(r.pourMl>0&&r.pickup!==1)throw new RangeError('Complete material recovery before top decantation');
 return{waterMl:r.waterMl,oilMl:r.oilMl,sorbentG:r.sorbentG,capacityGG:r.capacityGG,rateMin:r.rateMin,minutes:r.minutes,filmMlG:r.filmMlG,pickup:r.pickup,pourMl:r.pourMl};
}
export function oilCleanupState(raw:unknown){
 const q=validateOilCleanup(raw),rho=oilCleanupDensity.oil,initialOilG=q.oilMl*rho;
 const capacityOilG=q.sorbentG*q.capacityGG,endpointOilG=Math.min(initialOilG,capacityOilG);
 const survival=Math.exp(-q.rateMin*q.minutes),approach=-Math.expm1(-q.rateMin*q.minutes);
 const retainedOilG=endpointOilG*approach;
 const freeOilG=(initialOilG-endpointOilG)+endpointOilG*survival,freeOilMl=freeOilG/rho;
 const recoveredDryG=q.sorbentG*q.pickup,immersedDryG=q.sorbentG*(1-q.pickup);
 const recoveredOilG=retainedOilG*q.pickup,immersedOilG=retainedOilG*(1-q.pickup);
 const recoveredWaterMl=q.sorbentG*q.filmMlG*q.pickup,freeWaterMl=q.waterMl-recoveredWaterMl;
 const availableMl=freeWaterMl+freeOilMl,actualPourMl=Math.min(q.pourMl,availableMl);
 // A complete pour transfers the exact existing phase stocks. Subtracting
 // the rounded sum and then a phase could otherwise leave a phantom film.
 const emptied=q.pourMl>=availableMl;
 const receiverOilMl=emptied?freeOilMl:Math.min(actualPourMl,freeOilMl),receiverWaterMl=emptied?freeWaterMl:Math.max(0,actualPourMl-freeOilMl);
 const donorOilMl=freeOilMl-receiverOilMl,donorWaterMl=freeWaterMl-receiverWaterMl;
 const receiverOilG=receiverOilMl*rho,donorFreeOilG=donorOilMl*rho;
 const oilAfterG=recoveredOilG+immersedOilG+receiverOilG+donorFreeOilG;
 const waterAfterMl=recoveredWaterMl+receiverWaterMl+donorWaterMl;
 const dryAfterG=recoveredDryG+immersedDryG;
 const balanceWetG=q.pickup===1?q.sorbentG+recoveredOilG+recoveredWaterMl*oilCleanupDensity.water:null;
 const apparentOilGainG=balanceWetG===null?null:balanceWetG-q.sorbentG;
 const correctedOilGainG=balanceWetG===null?null:recoveredOilG;
 const oilReceiverPercent=actualPourMl===0?null:100*receiverOilMl/actualPourMl;
 const totalRecoveredOilG=recoveredOilG+receiverOilG;
 const surfaceRecoveredPercent=initialOilG===0?null:100*recoveredOilG/initialOilG;
 const totalRecoveredPercent=initialOilG===0?null:100*totalRecoveredOilG/initialOilG;
 return{inputs:q,initialOilG,capacityOilG,endpointOilG,survival,approach,retainedOilG,freeOilG,freeOilMl,recoveredDryG,immersedDryG,recoveredOilG,immersedOilG,recoveredWaterMl,freeWaterMl,availableMl,actualPourMl,unfilledRequestMl:q.pourMl-actualPourMl,receiverOilMl,receiverWaterMl,donorOilMl,donorWaterMl,receiverOilG,donorFreeOilG,oilAfterG,oilResidualG:oilAfterG-initialOilG,waterAfterMl,waterResidualMl:waterAfterMl-q.waterMl,dryAfterG,dryResidualG:dryAfterG-q.sorbentG,balanceWetG,apparentOilGainG,correctedOilGainG,oilReceiverPercent,totalRecoveredOilG,surfaceRecoveredPercent,totalRecoveredPercent,
  scope:'Selected surface-only oil retention and ideal settled top-layer decantation, not bulk absorption or measured named-material performance. Oil density0.85g/mL and water1g/mL are illustrative fixed references. Retained oil is conserved; water film carried by recovered material contributes to wet mass. Weighing is available only after complete material recovery. Top pouring collects free oil first, then water if over-poured; it is not bottom drainage from a separatory funnel. No emulsions,entrainment,desorption,chemical destruction,dissolved oil,real flow rate or safe-water certification is predicted. Free-phase geometry omits material and attached-film displacement. Floating precision is not instrument uncertainty.'};
}
