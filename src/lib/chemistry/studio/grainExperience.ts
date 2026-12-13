import {grainComparisonState} from '../grainComparison';
export const grainChapters=[
 {at:0,title:'Keep the mass equal',question:'More grains—or more sugar?',detail:'A has 8 coarse grains. B has 512 fine grains. Both contain the same 10 g sugar in 200 mL water at 20 °C.'},
 {at:10,title:'Start a fair comparison',question:'Which sample changes faster?',detail:'Follow both samples at the same model time. The fine grains expose more total surface for the same mass of sugar.'},
 {at:40,title:'Inspect the surface',question:'What changes when a grain is smaller?',detail:'Compare one grain from each sample at the same magnification. B has smaller individual grains, but more surface area across the entire sample.'},
 {at:60,title:'Check the same target',question:'Does more surface mean more solubility?',detail:'No. The temperature and reference capacity stay fixed. Grain size changes the time to the same 9 g dissolved target.'},
 {at:90,title:'Explain your evidence',question:'What would equal grain counts do?',detail:'Use the equal-count control, then swap A and B. Record evidence to show that size, rather than a cell label, changes the model result.'},
] as const;
export function grainChapter(time:number){return grainChapters.reduce((n,c,i)=>time>=c.at?i:n,0)}
export function grainExperience(countA:number,countB:number,time:number){
 const s=grainComparisonState(countA,countB,time),maxInitialSideCm=Math.max(s.a.initialSideCm,s.b.initialSideCm);
 return {...s,maxInitialSideCm,cells:[s.a,s.b].map((c,i)=>({...c,id:i?'B':'A',color:i?'#f5b784':'#81ddd1',dissolvedFraction:c.dissolvedG/10})),trace:Array.from({length:61},(_,i)=>{const t=time*i/60,p=grainComparisonState(countA,countB,t);return{time:t,a:p.a.dissolvedG,b:p.b.dissolvedG}})};
}
/** Cinematic clock is explicit: hold the common scientific state during inspection. */
export function grainStudioGuide(seconds:number){
 if(!Number.isFinite(seconds))throw new RangeError('Finite guide time required');
 const t=Math.max(0,Math.min(110,seconds));
 const timeS=t<=10?0:t<=40?(t-10)*.5:t<=60?15:t<=90?15+(t-60)*9.5:300;
 return {countA:8,countB:512,timeS,inspect:t>=40&&t<60,clockNote:t<10?'Prepare matched samples · model clock at 0 s':t<40?'Observation phase · 0.5 model s per guide s':t<60?'Inspection phase · model clock held at 15 s':t<90?'Target comparison · 9.5 model s per guide s':'Conclusion · model clock held at 300 s'};
}
