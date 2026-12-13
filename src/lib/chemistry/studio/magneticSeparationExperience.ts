import{magneticSeparationState,magneticSeparationDefaults,type MagneticSeparationParams}from'../magneticSeparation';
export const magneticPickupChapters=[
 {at:0,title:'Prepare the mixed sample',question:'Which material will the pickup attract?',detail:'The source contains 12 g reference iron and 36 g clean quartz sand. The fixed pickup face is 10 mm above the source.'},
 {at:10,title:'Compare force with weight',question:'When can a reference grain lift?',detail:'A supported grain leaves the source only if the upward magnetic force exceeds its weight. The demonstration is strongly slowed down.'},
 {at:35,title:'Inspect one response',question:'Do all iron references respond identically?',detail:'The reference grains have different chosen magnetic-response parameters. A weak field can recover only part of the iron.'},
 {at:60,title:'Follow the collection',question:'Does pure collected iron mean complete recovery?',detail:'Sand stays in the source in this ideal model. Track source, rising and captured iron separately instead of judging purity alone.'},
 {at:90,title:'Test a control',question:'Will reversing the pole reverse attraction?',detail:'The induced moment and local field gradient both reverse sign, so their product remains upward. Compare a fresh opposite-pole trial and a disabled-field control.'},
]as const;
export const magneticPickupChapter=(t:number)=>magneticPickupChapters.reduce((n,c,i)=>t>=c.at?i:n,0);
export function magneticPickupGuide(seconds:number){if(!Number.isFinite(seconds))throw new RangeError('Finite guide time required');const t=Math.max(0,Math.min(110,seconds));return{...magneticSeparationDefaults,timeS:t<10?0:t<35?(t-10)*.002:t<60?.05:t<90?.05+(t-60)/120:.3,inspect:t>=35&&t<60,clockNote:t<10?'Preparation · model time 0 s':t<35?'Slow pickup · 0.002 model s per guide s':t<60?'Response inspection · model clock held at 0.05 s':t<90?'Collection · 0.00833 model s per guide s':'Conclusion · model clock held at 0.3 s'}}
export function magneticPickupExperience(p:MagneticSeparationParams,timeS:number){const s=magneticSeparationState(p,timeS);return{...s,trace:Array.from({length:41},(_,i)=>{const t=timeS*i/40,a=magneticSeparationState(p,t);return{time:t,a:a.capturedIronG,b:a.sourceIronG}})}}

/** Manual75s playback encodes0.3 physical seconds, independent of the guide stages. */
export function pickupPhysicalTime(playbackS:number){if(!Number.isFinite(playbackS)||playbackS<0||playbackS>75)throw new RangeError('Manual playback0–75s required');return Math.min(.3,playbackS*.004)}
export function pickupPlaybackTime(physicalS:number){if(!Number.isFinite(physicalS)||physicalS<0||physicalS>.3)throw new RangeError('Physical time0–0.3s required');return physicalS/.004}
