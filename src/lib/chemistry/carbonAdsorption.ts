/** Selected independent-site finite-batch reference; no actual dye/carbon
 * calibration or drinking-water safety inference is supplied. */
export interface CarbonAdsorptionInputs{
 volumeMl:number;initialMgL:number;carbonG:number;capacityMgG:number;
 affinityLMg:number;rateMin:number;minutes:number;transfer:number;
}
export const defaultCarbonAdsorption:CarbonAdsorptionInputs={volumeMl:250,initialMgL:40,carbonG:.5,capacityMgG:20,affinityLMg:.04,rateMin:.12,minutes:30,transfer:0};
export function validateCarbonAdsorption(raw:unknown):CarbonAdsorptionInputs{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new TypeError('Explicit adsorption preparation required');
 const r=raw as CarbonAdsorptionInputs;
 for(const[key,min,max]of[['volumeMl',50,500],['initialMgL',0,100],['carbonG',0,5],['capacityMgG',0,40],['affinityLMg',0,.2],['rateMin',0,.5],['minutes',0,60],['transfer',0,1]]as const)
  if(typeof r[key]!=='number'||!Number.isFinite(r[key])||r[key]<min||r[key]>max)throw new RangeError(key);
 return{volumeMl:r.volumeMl,initialMgL:r.initialMgL,carbonG:r.carbonG,capacityMgG:r.capacityMgG,affinityLMg:r.affinityLMg,rateMin:r.rateMin,minutes:r.minutes,transfer:r.transfer};
}
export function carbonAdsorptionState(raw:unknown){
 const q=validateCarbonAdsorption(raw),v=q.volumeMl/1000,m0=q.initialMgL*v,s=q.carbonG*q.capacityMgG,K=q.affinityLMg;
 const a=v*K,b=v+K*(s-m0),discriminant=b*b+4*a*m0;
 let equilibriumMgL:number;
 if(m0===0)equilibriumMgL=0;
 else if(K===0||s===0)equilibriumMgL=q.initialMgL;
 else{const root=Math.sqrt(discriminant);equilibriumMgL=b>=0?2*m0/(b+root):(root-b)/(2*a)}
 const denominator=1+K*equilibriumMgL;
 const equilibriumAdsorbedMg=s*K*equilibriumMgL/denominator;
 const equilibriumDissolvedMg=equilibriumMgL*v;
 const approach=-Math.expm1(-q.rateMin*q.minutes),survival=Math.exp(-q.rateMin*q.minutes);
 const adsorbedMg=equilibriumAdsorbedMg*approach;
 const dissolvedMg=q.minutes===0||q.rateMin===0?m0:equilibriumDissolvedMg+equilibriumAdsorbedMg*survival;
 const concentrationMgL=dissolvedMg/v;
 const donorMl=q.volumeMl*(1-q.transfer),receiverMl=q.volumeMl*q.transfer;
 const donorDissolvedMg=dissolvedMg*(1-q.transfer),receiverDissolvedMg=dissolvedMg*q.transfer;
 const donorCarbonG=q.carbonG*(1-q.transfer),filterCarbonG=q.carbonG*q.transfer;
 const donorAdsorbedMg=adsorbedMg*(1-q.transfer),filterAdsorbedMg=adsorbedMg*q.transfer;
 const dyeAfterMg=donorDissolvedMg+receiverDissolvedMg+donorAdsorbedMg+filterAdsorbedMg;
 const loadingMgG=q.carbonG===0?null:adsorbedMg/q.carbonG;
 const occupiedFraction=s===0?null:adsorbedMg/s;
 const removalPercent=m0===0?null:100*adsorbedMg/m0;
 const filtrateMgL=q.transfer===0?null:concentrationMgL;
 const absorbance=filtrateMgL===null?null:.015*filtrateMgL;
 const transmissionPercent=absorbance===null?null:100*Math.pow(10,-absorbance);
 return{inputs:q,volumeL:v,initialDyeMg:m0,siteCapacityMg:s,quadraticA:a,quadraticB:b,discriminant,equilibriumMgL,equilibriumAdsorbedMg,equilibriumDissolvedMg,equilibriumBalanceMg:equilibriumAdsorbedMg+equilibriumDissolvedMg,approach,survival,adsorbedMg,dissolvedMg,concentrationMgL,donorMl,receiverMl,donorDissolvedMg,receiverDissolvedMg,donorCarbonG,filterCarbonG,donorAdsorbedMg,filterAdsorbedMg,dyeAfterMg,dyeResidualMg:dyeAfterMg-m0,loadingMgG,occupiedFraction,removalPercent,filtrateMgL,absorbance,transmissionPercent,
  scope:'Illustrative independent-site equilibrium and prescribed single-exponential approach, not measured activated-carbon/dye kinetics or pore diffusion. Filtration ideally transfers a fixed final-contact snapshot with complete solid retention, no additional adsorption, no filter holdup and no liquid loss. Dissolved dye plus carbon-retained dye is conserved; adsorption does not destroy dye. Clear-filtrate optical response uses an original coefficient 0.015 L/(mg cm) and 1 cm path, not actual dye extinction data. No optical reading before filtrate exists. Colour removal does not establish safe drinking water. No competition, speciation/pH, temperature dependence, biological destruction or real apparatus calibration is predicted.'};
}
