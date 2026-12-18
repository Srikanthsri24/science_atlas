/** CL-0173. Assigned constant-pressure process, not a named reagent prediction.
 * Uniform solution/cup temperature; fixed heat capacities; prescribed constant
 * process power during 60–180 s; linear exchange with a room initially at T0.
 * No evaporation, stirring heat, thermometer lag or kinetic law is modelled.
 */
export interface ThermalExchangeInputs {
  solutionG:number; cupJK:number; initialC:number; amountMol:number;
  enthalpyKjMol:number; conversion:number; conductanceWK:number; seconds:number;
}
export const thermalSpecificHeatJgK=4.184;
export const defaultThermalExchange:ThermalExchangeInputs={solutionG:100,cupJK:25,initialC:25,amountMol:.02,enthalpyKjMol:-40,conversion:1,conductanceWK:0,seconds:0};
export function validateThermalExchange(raw:ThermalExchangeInputs):ThermalExchangeInputs{
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new RangeError('Invalid calorimetry preparation');
  const limits={solutionG:[50,300],cupJK:[0,100],initialC:[15,35],amountMol:[0,.04],enthalpyKjMol:[-60,60],conversion:[0,1],conductanceWK:[0,5],seconds:[0,240]}as const;
  const result={}as ThermalExchangeInputs;
  for(const key of Object.keys(limits)as(keyof ThermalExchangeInputs)[]){
    const value=raw[key], [min,max]=limits[key];
    if(typeof value!=='number'||!Number.isFinite(value)||value<min||value>max)throw new RangeError(`Invalid ${key}`);
    result[key]=value;
  }
  return result;
}
export function thermalExchange(raw:ThermalExchangeInputs){
  const inputs=validateThermalExchange(raw),c=thermalSpecificHeatJgK;
  const solutionCapacityJK=inputs.solutionG*c,capacityJK=solutionCapacityJK+inputs.cupJK;
  const elapsedProcessS=Math.min(120,Math.max(0,inputs.seconds-60));
  const extentMol=inputs.amountMol*inputs.conversion*elapsedProcessS/120;
  const processPowerW=inputs.amountMol*inputs.conversion*inputs.enthalpyKjMol*1000/120;
  const processHeatJ=processPowerW*elapsedProcessS,k=inputs.conductanceWK;
  // expm1 avoids cancellation for small k; the k=0 branch is the exact limit.
  const warmingDeltaK=k===0?-processHeatJ/capacityJK:processPowerW/k*Math.expm1(-k*elapsedProcessS/capacityJK);
  const coolingS=Math.max(0,inputs.seconds-180);
  const deltaK=warmingDeltaK*Math.exp(-k*coolingS/capacityJK);
  const solutionHeatJ=solutionCapacityJK*deltaK,cupHeatJ=inputs.cupJK*deltaK;
  const storedHeatJ=capacityJK*deltaK;
  // Positive room heat means energy leaves the cup/solution for the room.
  const roomHeatJ=-processHeatJ-storedHeatJ;
  const finalObservation=inputs.seconds>=180;
  const resolvable=extentMol>0;
  const inferredEnthalpyKjMol=finalObservation&&resolvable?-(storedHeatJ+roomHeatJ)/extentMol/1000:null;
  const uncorrectedEnthalpyKjMol=finalObservation&&resolvable?-storedHeatJ/extentMol/1000:null;
  const classification=inputs.enthalpyKjMol<0?'exothermic':inputs.enthalpyKjMol>0?'endothermic':'zero assigned enthalpy';
  const phase=inputs.seconds<60?'baseline':inputs.seconds<180?'prescribed process':'post-process observation';
  return{inputs,solutionCapacityJK,capacityJK,elapsedProcessS,extentMol,processPowerW,processHeatJ,deltaK,temperatureC:inputs.initialC+deltaK,solutionHeatJ,cupHeatJ,storedHeatJ,roomHeatJ,energyResidualJ:processHeatJ+storedHeatJ+roomHeatJ,finalObservation,inferredEnthalpyKjMol,uncorrectedEnthalpyKjMol,classification,phase,
    roomPowerW:k*deltaK,activeProcessPowerW:inputs.seconds>=60&&inputs.seconds<180?processPowerW:0};
}
export type ThermalExchangeState=ReturnType<typeof thermalExchange>;
