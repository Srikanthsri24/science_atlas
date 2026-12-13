import{saltRecoveryState}from'../saltRecovery';
export const saltRecoveryChapters=[
 {at:0,title:'Prepare dissolved salt',question:'What remains when water leaves?',detail:'Start with 10 g dissolved reference salt and 100 g water at a maintained 25 °C.'},
 {at:15,title:'Concentrate the solution',question:'Has the salt disappeared?',detail:'Only water leaves as invisible vapour. The same salt remains in the solution while its concentration rises.'},
 {at:45,title:'Watch crystals grow',question:'Why does solid salt appear?',detail:'Further water loss reduces the equilibrium dissolved capacity. Salt transfers from dissolved ions into the model crystals; no nucleation kinetics is solved.'},
 {at:70,title:'Follow both phase budgets',question:'How much salt remains dissolved?',detail:'Track dissolved salt and crystals separately, and track water still in the dish plus water transferred to air.'},
 {at:100,title:'Describe the recovered material',question:'Is every gram left in the dish dry salt?',detail:'No. The chosen exponential model retains some water at every finite supported time. Report crystals, dissolved salt and wet contents separately.'},
]as const;
export const saltRecoveryChapter=(t:number)=>saltRecoveryChapters.reduce((n,c,i)=>t>=c.at?i:n,0);
export function saltRecoveryStudioGuide(seconds:number){if(!Number.isFinite(seconds))throw new RangeError('Finite guide time required');const t=Math.max(0,Math.min(120,seconds));return{saltG:10,rateSInv:.0005,timeS:t<15?0:t<45?(t-15)*2500/30:t<70?2500+(t-45)*60:t<100?4000+(t-70)*3200/30:7200,inspect:t>=45&&t<70,clockNote:t<15?'Preparation ·physical time 0 s':t<45?'Concentration ·83⅓ physical s per guide s':t<70?'Crystallization ·60 physical s per guide s':t<100?'Late evaporation ·106⅔ physical s per guide s':'Conclusion ·physical clock held at 7200 s'}}
export function saltRecoveryExperience(saltG:number,rateSInv:number,timeS:number){const s=saltRecoveryState(saltG,rateSInv,timeS);return{...s,trace:Array.from({length:41},(_,i)=>{const t=timeS*i/40,p=saltRecoveryState(saltG,rateSInv,t);return{time:t,a:p.dissolvedSaltG,b:p.crystalSaltG}})}}
/** Two-minute manual playback encodes two hours of physical model time. */
export function recoveryPhysicalTime(playbackS:number){if(!Number.isFinite(playbackS)||playbackS<0||playbackS>120)throw new RangeError('Playback0–120s required');return Math.min(7200,playbackS*60)}
export function recoveryPlaybackTime(physicalS:number){if(!Number.isFinite(physicalS)||physicalS<0||physicalS>7200)throw new RangeError('Physical time0–7200s required');return physicalS/60}
