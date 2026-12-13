import{inkChromatographyState}from'../inkChromatography';
export const inkChromatographyChapters=[
 {at:0,title:'Place the mixed spot',question:'Why must the origin stay above the solvent pool?',detail:'The reference dyes start together on the 2 cm pencil line, above the constant 0.8 cm solvent pool.'},
 {at:15,title:'Reach the origin',question:'Can Rf be measured before development?',detail:'The wet front first rises to the origin. Before there is positive front travel above the origin, the measured distance ratio is undefined.'},
 {at:35,title:'Inspect the developing bands',question:'Why do the two peaks travel different distances?',detail:'Chosen dye affinities give different reference distribution ratios. Measure both dye peaks and solvent-front travel from the same origin.'},
 {at:70,title:'Follow broadening and separation',question:'Does one visible band prove one dye?',detail:'Both profiles broaden while each keeps its 1 mg reference mass. Equal affinities can leave two dyes overlapping.'},
 {at:100,title:'Measure and compare',question:'What does Rf tell you here?',detail:'It is a ratio of peak distance to solvent-front distance in this model, not a chemical identity or purity certificate.'},
]as const;
export const inkChromatographyChapter=(t:number)=>inkChromatographyChapters.reduce((n,c,i)=>t>=c.at?i:n,0);
export function inkStudioGuide(seconds:number){if(!Number.isFinite(seconds))throw new RangeError('Finite guide time required');const t=Math.max(0,Math.min(120,seconds));return{blueK:2,yellowK:.5,capillaryCm2S:.12,timeS:t<15?0:t<35?(t-15):t<70?20+(t-35)*8:t<100?300+(t-70)*10:600,inspect:t>=35&&t<70,clockNote:t<15?'Preparation ·physical time 0 s':t<35?'Origin wetting ·1 physical s per guide s':t<70?'Band development ·8 physical s per guide s':t<100?'Late development ·10 physical s per guide s':'Conclusion ·physical clock held at 600 s'}}
export function inkStudioExperience(blueK:number,yellowK:number,capillary:number,timeS:number){const s=inkChromatographyState(blueK,yellowK,capillary,timeS);return{...s,trace:Array.from({length:41},(_,i)=>{const t=timeS*i/40,p=inkChromatographyState(blueK,yellowK,capillary,t);return{time:t,a:p.bands[0].peakTravelCm,b:p.bands[1].peakTravelCm}})}}
export function inkPhysicalTime(playbackS:number){if(!Number.isFinite(playbackS)||playbackS<0||playbackS>120)throw new RangeError('Playback0–120s required');return playbackS*5}
export function inkPlaybackTime(physicalS:number){if(!Number.isFinite(physicalS)||physicalS<0||physicalS>600)throw new RangeError('Physical time0–600s required');return physicalS/5}
