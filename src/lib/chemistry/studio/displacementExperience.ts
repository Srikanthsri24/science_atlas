import {solidDisplacementState,type DisplacementSpecimen} from '../solidDisplacement';
export const displacementChapters=[
 {at:0,title:'Read before lowering',question:'What is the starting water reading?',detail:'The dense, insoluble solid hangs clear of the water. Record V₁ at eye level before moving it.'},
 {at:10,title:'Lower slowly',question:'Does a partly immersed solid reveal its whole volume?',detail:'Only the submerged part excludes water. The rising level measures immersed volume, not necessarily the full object.'},
 {at:40,title:'Read at eye level',question:'When does the difference give the solid volume?',detail:'At the immersed hold, check that the entire solid is underwater. Add any collected overflow to V₂ − V₁.'},
 {at:60,title:'Lift and account',question:'Where does overflow go after lifting?',detail:'The reading falls as the solid leaves the water. Captured overflow stays in the receiver; it does not automatically return.'},
 {at:90,title:'Test the method',question:'Can a smaller reading hide a larger solid?',detail:'Prepare an 80 mL / 30 cm³ trial. Compare a full-immersion reading with and without the overflow correction.'},
] as const;
export const displacementChapter=(t:number)=>displacementChapters.reduce((n,c,i)=>t>=c.at?i:n,0);
export function displacementStudioGuide(seconds:number){if(!Number.isFinite(seconds))throw new RangeError('Finite guide time required');const t=Math.max(0,Math.min(110,seconds));return{specimen:'glass' as const,volumeCm3:20,waterML:50,timeS:t<10?0:t<40?(t-10)*1.5:t<60?45:t<90?45+(t-60)*2.5:120,inspect:t>=40&&t<60,clockNote:t<10?'Preparation · model time 0 s':t<40?'Lowering · 1.5 model s per guide s':t<60?'Eye-level reading · model clock held at 45 s':t<90?'Withdrawal · 2.5 model s per guide s':'Conclusion · model clock held at 120 s'}}
export function displacementExperience(specimen:DisplacementSpecimen,volumeCm3:number,waterML:number,timeS:number){const s=solidDisplacementState(specimen,volumeCm3,waterML,timeS);return{...s,trace:Array.from({length:61},(_,i)=>{const t=timeS*i/60,p=solidDisplacementState(specimen,volumeCm3,waterML,t);return{time:t,a:p.readingML,b:p.capturedOverflowML}})}}
