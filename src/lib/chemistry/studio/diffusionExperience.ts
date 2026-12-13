import {stillWaterDiffusion} from '../stillWaterDiffusion';
export const diffusionChapters=[
 {at:0,title:'A concentrated start',question:'Can colour spread without stirring?',detail:'A magnified closed microcell starts with a central dye spot. The cell is millimetres wide, not a full beaker.'},
 {at:10,title:'Follow the gradient',question:'Where does the dye spread?',detail:'Diffusion broadens the concentration field without any imposed stirring. Darker colour is a concentration proxy, not visible molecules.'},
 {at:40,title:'Inspect a central slice',question:'Is the centre still more concentrated?',detail:'Inspect the computed central plane at a fixed 600 model seconds. A slice and a projected view encode different quantities.'},
 {at:60,title:'Meet the closed walls',question:'Can the free-space formula work forever?',detail:'Closed boundaries limit spreading. Use the finite-cell solution after the walls affect the distribution.'},
 {at:90,title:'Test a fair comparison',question:'Does uniform colour mean the dye disappeared?',detail:'No dye leaves the cell. Compare fresh cells at matched model times, changing only size or effective reference radius.'},
] as const;
export const diffusionChapter=(t:number)=>diffusionChapters.reduce((n,c,i)=>t>=c.at?i:n,0);
export function diffusionStudioGuide(seconds:number){if(!Number.isFinite(seconds))throw new RangeError('Finite guide time required');const t=Math.max(0,Math.min(110,seconds));return{sideMM:2,radiusNM:.7,timeS:t<10?0:t<40?(t-10)*20:t<60?600:t<90?600+(t-60)*100:3600,inspect:t>=40&&t<60,clockNote:t<10?'Preparation · model time 0 s':t<40?'Diffusion · 20 model s per guide s':t<60?'Central slice · model clock held at 600 s':t<90?'Late diffusion · 100 model s per guide s':'Conclusion · model clock held at 3600 s'}}
export function diffusionExperience(sideMM:number,radiusNM:number,timeS:number){const s=stillWaterDiffusion(sideMM,radiusNM,timeS);return{...s,trace:Array.from({length:41},(_,i)=>{const t=timeS*i/40,p=stillWaterDiffusion(sideMM,radiusNM,t);return{time:t,a:p.axisVarianceMM2,b:p.freeSpaceVarianceMM2}})}}
