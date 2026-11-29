/** Finite-fuel, well-mixed water/can teaching calorimeter.
 * Heat capture and conductance are explicit illustrative model parameters,
 * not fitted real-burner efficiencies or an adiabatic-flame calculation. */
export const calorimetryFuels={
 methanol:{title:'Methanol reference',formula:'CH₃OH(l)',molarMassG:32.0419,combustionKJmol:-725.7},
 ethanol:{title:'Ethanol reference',formula:'C₂H₅OH(l)',molarMassG:46.0684,combustionKJmol:-1367.6},
} as const;
export interface FuelCalorimetryInputs {fuel:keyof typeof calorimetryFuels;fuelG:number;waterG:number;canJK:number;capture:number;lossWK:number;seconds:number}
export const calorimetryReference={waterJgK:4.18,ambientC:20,burnRateGs:.002,burnerTareG:100} as const;
export const defaultFuelCalorimetry:FuelCalorimetryInputs={fuel:'ethanol',fuelG:.2,waterG:100,canJK:40,capture:.35,lossWK:.4,seconds:0};
export function validateFuelCalorimetry(raw:unknown):FuelCalorimetryInputs{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new TypeError('Calorimeter preparation required');
 const q=raw as FuelCalorimetryInputs;if(!Object.hasOwn(calorimetryFuels,q.fuel))throw new RangeError('Choose a reference fuel');
 for(const [key,min,max] of [['fuelG',0,.4],['waterG',50,250],['canJK',20,80],['capture',.1,.6],['lossWK',0,2],['seconds',0,240]] as const)
  if(typeof q[key]!=='number'||!Number.isFinite(q[key])||q[key]<min||q[key]>max)throw new RangeError(key);
 return{fuel:q.fuel,fuelG:q.fuelG,waterG:q.waterG,canJK:q.canJK,capture:q.capture,lossWK:q.lossWK,seconds:q.seconds};
}
/** Integral kernel x−(1−exp(−x)), retaining positive small loss terms. */
export function calorimetryLossKernel(x:number){
 if(!Number.isFinite(x)||x<0)throw new RangeError('Nonnegative finite decay time required');
 return x<.0001?x*x*(.5+x*(-1/6+x*(1/24+x*(-1/120+x/720)))):x+Math.expm1(-x);
}
export function fuelCalorimetryState(raw:unknown){
 const q=validateFuelCalorimetry(raw),k=calorimetryReference,fuel=calorimetryFuels[q.fuel];
 const referenceJg=-fuel.combustionKJmol*1000/fuel.molarMassG;
 const waterJK=q.waterG*k.waterJgK,totalJK=waterJK+q.canJK,decayS=q.lossWK/totalJK;
 const exhaustionS=q.fuelG/k.burnRateGs,burningS=Math.min(q.seconds,exhaustionS),coolingS=q.seconds-burningS;
 const burnedG=q.seconds>=exhaustionS?q.fuelG:k.burnRateGs*q.seconds;
 const remainingFuelG=Math.max(0,q.fuelG-burnedG),chemicalJ=burnedG*referenceJg;
 const capturedJ=q.capture*chemicalJ,escapedJ=(1-q.capture)*chemicalJ;
 const heatingDecay=decayS*burningS,coolingDecay=decayS*coolingS;
 const phi=heatingDecay===0?1:-Math.expm1(-heatingDecay)/heatingDecay;
 const endHeatingJ=capturedJ*phi;
 const heatingLossJ=heatingDecay===0?0:capturedJ*calorimetryLossKernel(heatingDecay)/heatingDecay;
 const storedJ=endHeatingJ*Math.exp(-coolingDecay),coolingLossJ=endHeatingJ*-Math.expm1(-coolingDecay);
 const lossJ=heatingLossJ+coolingLossJ,riseK=storedJ/totalJK,waterJ=waterJK*riseK,canJ=q.canJK*riseK;
 const beforeBurnerG=k.burnerTareG+q.fuelG,afterBurnerG=k.burnerTareG+remainingFuelG;
 return{inputs:q,fuel,referenceJg,waterJK,totalJK,decayS,exhaustionS,burningS,coolingS,burnedG,remainingFuelG,chemicalJ,capturedJ,escapedJ,
  heatingDecay,coolingDecay,phi,endHeatingJ,heatingLossJ,coolingLossJ,storedJ,lossJ,riseK,waterJ,canJ,beforeBurnerG,afterBurnerG,
  temperatureC:k.ambientC+riseK,burning:q.fuelG>0&&q.seconds<exhaustionS,
  apparentWaterJg:burnedG>0?waterJ/burnedG:null,
  capturedStoredJg:burnedG>0?storedJ/burnedG:null,
  reconstructedReferenceJg:burnedG>0?(storedJ+lossJ)/q.capture/burnedG:null,
  energyResidualJ:chemicalJ-escapedJ-lossJ-storedJ,
  scope:'Selected standard combustion references use liquid fuel and liquid-water products. The effective uncaptured heat includes unrecovered exhaust/phase energy; the apparatus does not collect or measure condensed exhaust water. Water and can share a uniform temperature; no evaporation, boiling, spatial gradients, combustion chemistry, burner-rate feedback or measured real efficiency is predicted. Reconstruction requires the capture/loss model, not just experimental thermometer readings.'};
}
