import {doubleDisplacementInventory} from './doubleDisplacementInventory';
import {type DoubleDisplacementInputs} from './doubleDisplacement';
export function doubleDisplacementNarration(inputs:DoubleDisplacementInputs){
 const q=doubleDisplacementInventory(inputs),t=q.inputs.seconds;
 if(!q.inputs.contact)return 'Separate-stock control: neither stock enters the receiver. Solutes remain in their original stocks and no selected solid forms. This does not claim that merely unstirred touching solutions cannot react.';
 if(t<30)return 'Inspect two standardized stocks and receiver water. Write the molecular and full ionic equations before cancelling spectator ions.';
 if(t<60)return 'Stock A enters the receiver. Its counterions arrive with it, maintaining charge balance. No second reactant has yet arrived.';
 if(t<180){
  if(inputs.programme==='soluble')return 'The control mixes soluble ions. All four ion types remain in solution; rewriting their formal partners does not establish a net ionic reaction.';
  if(q.solidG===0)return 'Stock B is scheduled to enter over 120 teaching seconds. At this frame the selected ionic product is no greater than Ksp, so the model forms no precipitate. Check missing ions, dilution and delivered amounts.';
  return 'Stock B enters over a 120-second teaching interval. Follow formed solid and unchanged spectator accounts. Each frame assumes equilibrium; time does not predict a reaction rate.';
 }
 if(q.solidG===0)return inputs.programme==='soluble'?'Delivery is complete. All selected ions remain dissolved, with no net ionic precipitation reaction. Record this soluble control and verify its charge and mass accounts.':'Delivery is complete. The selected equilibrium model forms no precipitate for this preparation. Settling cannot create product. Record delivered and dissolved amounts and explain the control.';
 if(t<210)return 'Delivery is complete. The chosen settled fraction redistributes formed solid between suspension and sediment; total solid yield is unchanged.';
 return 'Record final observations. Balance atoms and solution charge, then add stock, dissolved and solid solute masses. Explain which ions reacted and which cancelled.';
}
