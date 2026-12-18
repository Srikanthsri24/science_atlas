import {hydrogenConcentration,type HydrogenInputs} from './hydrogenConcentration';
import {hydrogenNumber as f} from './hydrogenConcentrationRecord';
export function hydrogenNarration(inputs:HydrogenInputs){
 const s=hydrogenConcentration(inputs);
 if(inputs.seconds<20)return `Read initial pH ${f(inputs.initialPH)}. Invert the logarithm: hydrogen concentration is (1 mol/L) × 10 raised to minus pH. The walkthrough pointer is a teaching annotation; sample pH is unchanged.`;
 if(inputs.seconds<40)return `Apply the exponent: 10^(−${f(inputs.initialPH)}) gives ${f(s.initialHydrogenMolL)} mol/L. Keep concentration separate from amount; litres are needed for n = H × V.`;
 if(inputs.seconds<60)return `Compare the reference pH ${f(inputs.referencePH)}. Initial/reference hydrogen concentration is 10^(${f(inputs.referencePH)} − ${f(inputs.initialPH)}) = ${f(s.initialToReferenceRatio)}. No water has moved yet.`;
 if(inputs.waterMl===0)return 'No-water control: no liquid transfers and pH stays at its initial value. Concentration and amount remain distinct quantities.';
 if(inputs.initialPH===7)return 'Neutral-water control: H and OH remain equal at10⁻⁷ mol/L. Their amounts increase with receiving volume; hydronium amount is not conserved.';
 if(inputs.seconds<180)return `${inputs.initialPH<7?'Acidic':'Basic'} reference approaches neutrality from ${inputs.initialPH<7?'below':'above'}. Reservoir stock falls as receiving volume grows. Water re-equilibrates; current H₃O⁺ is ${f(s.hydrogenMolL)} mol/L.`;
 return 'Water addition has ended. Compare the equilibrium concentration with naive H/F. Near neutrality, water supplies or recombines ions. Report the conserved spectator amount and the limits of the unbuffered reference model.';
}
export function hydrogenWalkthrough(inputs:HydrogenInputs){
 return{visible:inputs.seconds<60,pointerPH:inputs.initialPH+(inputs.referencePH-inputs.initialPH)*Math.min(1,inputs.seconds/60),radius:5+1.5*Math.sin(inputs.seconds*Math.PI),stage:inputs.seconds<20?'Invert logarithm':inputs.seconds<40?'Apply exponent':'Compare reference'};
}
