/** CL-0175. Ideal concentration-based pH at fixed25°C.
 * Dilution is an unbuffered monovalent strong-acid/base reference inferred
 * from the initial net ionic excess, not a universal prediction for any sample.
 * Water addition is prescribed during60–180teaching seconds; mixing is instant.
 */
export interface HydrogenInputs {initialPH:number;referencePH:number;sampleMl:number;waterMl:number;seconds:number}
export const hydrogenReference={kw:1e-14,temperatureC:25,standardMolL:1,avogadroMol:6.02214076e23,durationS:240}as const;
export const defaultHydrogen:HydrogenInputs={initialPH:3,referencePH:4,sampleMl:100,waterMl:900,seconds:0};
export function validateHydrogen(raw:HydrogenInputs):HydrogenInputs{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new RangeError('Invalid pH preparation');
 const limits={initialPH:[1,13],referencePH:[1,13],sampleMl:[10,100],waterMl:[0,900],seconds:[0,240]}as const;
 const p={}as HydrogenInputs;for(const key of Object.keys(limits)as(keyof HydrogenInputs)[]){const v=raw[key],[lo,hi]=limits[key];if(typeof v!=='number'||!Number.isFinite(v)||v<lo||v>hi)throw new RangeError(`Invalid ${key}`);p[key]=v;}return p;
}
export function hydrogenConcentration(raw:HydrogenInputs){
 const inputs=validateHydrogen(raw),kw=hydrogenReference.kw;
 const initialHydrogenMolL=10**(-inputs.initialPH),initialHydroxideMolL=kw/initialHydrogenMolL,referenceHydrogenMolL=10**(-inputs.referencePH);
 // H−OH = −2√Kw sinh(ln10(pH−7)); stable for nearly neutral inputs.
 const initialExcessMolL=-2e-7*Math.sinh(Math.LN10*(inputs.initialPH-7));
 const deliveryFraction=Math.max(0,Math.min(1,(inputs.seconds-60)/120));
 const deliveredWaterMl=inputs.waterMl*deliveryFraction,waterStockMl=inputs.waterMl-deliveredWaterMl,volumeMl=inputs.sampleMl+deliveredWaterMl,volumeL=volumeMl/1000;
 const dilutionFactor=volumeMl/inputs.sampleMl,excessMolL=initialExcessMolL/dilutionFactor;
 const root=Math.hypot(excessMolL,2e-7),hydrogenMolL=excessMolL>=0?(excessMolL+root)/2:2*kw/(root-excessMolL),hydroxideMolL=kw/hydrogenMolL;
 const pH=-Math.log10(hydrogenMolL),pOH=-Math.log10(hydroxideMolL),hydrogenMol=hydrogenMolL*volumeL;
 const counterion=initialExcessMolL>0?'Cl⁻':initialExcessMolL<0?'Na⁺':'none';
 const counterionInitialMol=Math.abs(initialExcessMolL)*inputs.sampleMl/1000,counterionCurrentMol=Math.abs(excessMolL)*volumeL;
 return{inputs,initialHydrogenMolL,initialHydroxideMolL,referenceHydrogenMolL,initialExcessMolL,deliveryFraction,deliveredWaterMl,waterStockMl,volumeMl,volumeL,dilutionFactor,excessMolL,hydrogenMolL,hydroxideMolL,pH,pOH,hydrogenMol,hydrogenEntityCount:hydrogenMol*hydrogenReference.avogadroMol,counterion,counterionInitialMol,counterionCurrentMol,counterionResidualMol:counterionCurrentMol-counterionInitialMol,waterProduct:hydrogenMolL*hydroxideMolL,chargeResidualMolL:hydrogenMolL-hydroxideMolL-excessMolL,initialToReferenceRatio:10**(inputs.referencePH-inputs.initialPH),currentToReferenceRatio:hydrogenMolL/referenceHydrogenMolL,naiveHydrogenMolL:initialHydrogenMolL/dilutionFactor,naivePH:inputs.initialPH+Math.log10(dilutionFactor),waterInventoryResidualMl:waterStockMl+volumeMl-inputs.sampleMl-inputs.waterMl};
}
