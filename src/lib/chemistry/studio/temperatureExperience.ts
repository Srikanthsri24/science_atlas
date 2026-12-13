import {temperatureComparisonState, temperatureDissolvingGuide} from '../temperatureDissolving';

export const temperatureChapters = [
  {at:0, title:'Make a fair test', question:'What should stay the same?', detail:'Use 10 g of sugar and 200 mL of water in each cell. Only the water temperature changes.'},
  {at:10, title:'Follow the grains', question:'Where does the sugar go?', detail:'Watch the solid grains shrink. Dissolved sugar is still in the water; dissolving does not make a new substance.'},
  {at:40, title:'Compare the evidence', question:'Which reaches the same target first?', detail:'Compare both samples at the same model time. The dotted line marks 9 g dissolved, not saturation.'},
  {at:70, title:'Account for the sugar', question:'Has any sugar disappeared?', detail:'Add the solid and dissolved masses. Each sample still contains 10 g of sugar, including after the solid is gone.'},
  {at:90, title:'Test your explanation', question:'What would equal temperatures do?', detail:'Try equal temperatures, then swap A and B. Use your recorded evidence to explain the result.'},
] as const;
export const temperatureGuideSeconds = 110;
export function temperatureChapter(time:number) {
  return temperatureChapters.reduce((index,chapter,i)=>time>=chapter.at?i:index,0);
}
export function temperatureTrace(a:number,b:number,time:number) {
  const stop=Math.max(0,Math.min(180,time));
  return Array.from({length:61},(_,i)=>{
    const t=stop*i/60,s=temperatureComparisonState(a,b,t);
    return {time:t,a:s.a.dissolvedG,b:s.b.dissolvedG};
  });
}
/** One common model state drives the beakers, grains, graph and readings. */
export function temperatureExperience(a:number,b:number,time:number) {
  const state=temperatureComparisonState(a,b,time);
  return {...state,cells:[state.a,state.b].map((cell,i)=>({
    ...cell,id:i?'B':'A',color:i?'#f5b784':'#81ddd1',
    grainScale:cell.sideCm/cell.initialSideCm,
    dissolvedFraction:cell.dissolvedG/cell.initialSugarG,
  })),trace:temperatureTrace(a,b,time)};
}
export {temperatureDissolvingGuide};
