import {thermalExchange,type ThermalExchangeInputs} from './thermalExchange';
import {thermalNumber as f} from './thermalExchangeRecord';
export function thermalNarration(inputs:ThermalExchangeInputs){
 const s=thermalExchange(inputs);
 if(inputs.seconds<60)return 'Identify the process system and its thermal surroundings. Record their common initial temperature. A signed enthalpy is assigned; no process heat has yet been transferred.';
 if(inputs.amountMol===0||inputs.conversion===0)return 'No converted process amount: temperature stays at the initial room temperature and every heat account is zero. Molar enthalpy cannot be inferred by dividing by zero.';
 if(inputs.enthalpyKjMol===0)return 'The assigned process enthalpy is zero. Conversion can proceed without a net temperature change in this model. Zero temperature change alone does not demonstrate that no process occurred.';
 if(inputs.seconds<180)return `${s.classification}: signed process heat is ${f(s.processHeatJ)} J. Solution and cup ${s.deltaK<0?'cool':'warm'} together. ${inputs.conductanceWK===0?'No heat crosses the outer boundary.':s.roomPowerW>0?'Some energy transfers outward to the room.':'The room supplies energy inward to the cooling contents.'} Compare all three surroundings accounts.`;
 return inputs.conductanceWK>0?'The prescribed process has stopped. The cup relaxes toward room temperature. A late estimate ignoring room exchange underestimates the enthalpy magnitude; the correction uses model-known room heat.':'The prescribed process has stopped. In the isolated model the final temperature remains steady. Reconcile signed process heat with the separate solution and cup accounts.';
}
/** Moving glyphs show direction, not microscopic energy packets or calibrated flux. */
export function thermalCues(inputs:ThermalExchangeInputs){
 const s=thermalExchange(inputs),phase=(inputs.seconds%3)/3;
 return {
  processVisible:s.activeProcessPowerW!==0,
  processDirection:s.activeProcessPowerW<0?'outward':'inward',
  processX:s.activeProcessPowerW<0?-.4-phase*1.8:-2.2+phase*1.8,
  roomVisible:s.roomPowerW!==0,
  roomDirection:s.roomPowerW>0?'outward':'inward',
  roomX:s.roomPowerW>0?1.5+phase*1.5:3-phase*1.5,
 };
}
