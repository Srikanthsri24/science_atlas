import {saltSaturationAt,saltSaturationGuide} from '../saltSaturation';
export const saturationChapters=[
 {at:0,title:'Prepare measured portions',question:'How much salt will the water hold?',detail:'Start with 100 mL water at 25 °C. The salt supply contains twelve measured 5 g portions.'},
 {at:10,title:'Add and wait',question:'Does a visible solid always mean saturation?',detail:'Watch a 5 g portion transfer into the vessel, then allow time for dissolution. Early residue may still dissolve.'},
 {at:50,title:'Follow the evidence',question:'Where is the salt after it dissolves?',detail:'The dissolved salt stays in the vessel. Its mass contributes to the tared balance reading, even when the liquid looks clear.'},
 {at:70,title:'Cross the capacity',question:'Why does some solid remain?',detail:'The model reference capacity is 36 g in 100 mL starting water. Adding 40 g leaves at least 4 g equilibrium excess.'},
 {at:90,title:'Explain the two residues',question:'What would more water change?',detail:'Compare the same salt additions in a fresh 200 mL sample. Separate excess beyond capacity from the part still dissolving.'},
] as const;
export function saturationChapter(time:number){return saturationChapters.reduce((n,c,i)=>time>=c.at?i:n,0)}
export function saturationExperience(doses:number,waterMl:number,doseClockS:number){
 const s=saltSaturationAt(doses,waterMl,doseClockS);
 const points=Array.from({length:doses},(_,i)=>{const p=saltSaturationAt(i,waterMl,122);return{time:p.addedG,a:p.dissolvedG,b:Math.min(p.addedG,p.capacityG)}});
 points.push({time:s.addedG,a:s.dissolvedG,b:s.targetDissolvedG});
 return {...s,trace:points,phase:s.doses===0?'Water only':s.pourFraction<1?'Transferring salt':s.holdS<120?'Allowing time to dissolve':'Prescribed hold complete'};
}
export {saltSaturationGuide};
