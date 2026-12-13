import{volumeReadingsState,volumeReadingsGuide,type VolumeReadingMode}from'../volumeReadings';
export const volumeChapters=[
{at:0,title:'Prepare equal aliquots',question:'Does equal volume mean equal height?',detail:'A wide beaker and a narrow cylinder receive separate, equal reference aliquots. Their internal areas differ.'},
{at:15,title:'Follow the transfer',question:'Why does the cylinder level rise faster?',detail:'Each receives 1 mL/s. Mean height is volume divided by cross-sectional area. A moving surface has no settled reading yet.'},
{at:79,title:'Read the beaker',question:'Where is the bottom of the meniscus?',detail:'Flow has stopped. Inspect the beaker’s own 10 mL divisions and apply the chosen reporting convention.'},
{at:95,title:'Read the cylinder',question:'What do finer divisions improve?',detail:'The cylinder has 1 mL divisions. A finer reporting increment reduces the rounding-only bound in this exercise.'},
{at:110,title:'Challenge accuracy',question:'Does a finer scale remove bias?',detail:'Compare with the known reference, then test a common +2 mL bias. Resolution alone does not establish accuracy or total uncertainty.'}
]as const;
export const volumeChapter=(t:number)=>volumeChapters.reduce((n,c,i)=>t>=c.at?i:n,0);
export function volumeStudioGuide(t:number){const s=volumeReadingsGuide(t);return{...s,inspect:t>=79,selected:(t>=95?1:0)as 0|1}}
export function volumeExperience(target:number,bias:number,mode:VolumeReadingMode,time:number){const s=volumeReadingsState(target,bias,mode,time);return{...s,trace:Array.from({length:41},(_,i)=>{const t=time*i/40,v=volumeReadingsState(target,bias,mode,t);return{time:t,a:v.receivedMl,b:v.supplyRemainingMl}})}}
