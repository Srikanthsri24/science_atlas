import{crystallizationState,type CrystallizationInputs}from'./crystallizationYield';
export type CrystalPoint=[number,number,number];
type Pool=keyof ReturnType<typeof crystallizationState>['current'];
export const crystallizationVessels:{id:string;x:number;y:number;r:number;h:number;waterPool:Pool;solidPool:Pool|null;waterRangeG:number;maxFillH:number;label:string}[]=[
 {id:'prep',x:-13,y:15,r:2.3,h:5,waterPool:'prepWaterG',solidPool:'prepSolidG',waterRangeG:100,maxFillH:4.2,label:'Heated preparation'},
 {id:'cool',x:-5,y:5.7,r:2.3,h:5,waterPool:'crystallizerWaterG',solidPool:'crystallizerCrystalG',waterRangeG:100,maxFillH:4.2,label:'Cooling crystallizer'},
 {id:'mother',x:5,y:-4,r:2.1,h:5,waterPool:'motherWaterG',solidPool:null,waterRangeG:100,maxFillH:4.2,label:'Mother liquor'},
 {id:'wash',x:11,y:-4,r:1.7,h:5,waterPool:'washWasteWaterG',solidPool:null,waterRangeG:100,maxFillH:4.2,label:'Wash receiver'},
 {id:'stock',x:11,y:10,r:1.5,h:3,waterPool:'washUnusedG',solidPool:null,waterRangeG:10,maxFillH:2.4,label:'Fresh cold wash'}
];
/** Deliberately normalized solvent-mass levels, not solution-volume calibration. */
export function crystallizationFillHeight(vessel:typeof crystallizationVessels[number],massG:number){if(!Number.isFinite(massG)||massG<0||massG>vessel.waterRangeG)throw new RangeError('Solvent mass exceeds this reference vessel');return vessel.maxFillH*massG/vessel.waterRangeG;}
export function crystallizationGeometry(raw:CrystallizationInputs){const s=crystallizationState(raw),vessels=crystallizationVessels.map(v=>({...v,waterG:s.current[v.waterPool],solidG:v.solidPool?s.current[v.solidPool]:0,fillHeight:crystallizationFillHeight(v,s.current[v.waterPool])})),surface=(id:string)=>{const v=vessels.find(v=>v.id===id)!;return v.y+.1+v.fillHeight;};const paths:Record<string,[CrystalPoint,CrystalPoint]>={hot:[[-10.6,15.1,0],[-5,14.8,0]],hotDrip:[[-5,11.8,0],[-5,surface('cool'),0]],cold:[[-2.6,5.8,0],[5,5.4,0]],coldDrip:[[5,2.4,0],[5,surface('mother'),0]],wash:[[9.4,10,0],[5,5.4,0]],washDrain:[[5,2.4,0],[11,surface('wash'),0]]};return{vessels,paths};}
