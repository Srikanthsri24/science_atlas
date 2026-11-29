import{oxygenBudgetState,defaultOxygenBudget,type OxygenBudgetInputs,type MixturePoint}from'./oxygenBudget';
export type OxygenVector=[number,number,number];
export function oxygenBudgetGeometry(raw:OxygenBudgetInputs,portrait=false,displaySeconds=0){
 if(!Number.isFinite(displaySeconds)||displaySeconds<0||displaySeconds>180)throw new RangeError('Display clock 0–180 seconds');
 const state=oxygenBudgetState(raw),q=state.inputs;
 const origin:OxygenVector=portrait?[-4,-1,0]:[1,4,0],width=8;
 const mixturePosition=([x,y]:MixturePoint):OxygenVector=>[origin[0]+width*(x+.5*y),origin[1]+width*Math.sqrt(3)/2*y,.12];
 const corners=[{id:'carbon',label:'C reference',colour:'#9eacbf',fractions:[0,0] as MixturePoint},{id:'co2',label:'CO₂',colour:'#85dbc2',fractions:[1,0] as MixturePoint},{id:'co',label:'CO',colour:'#b6a1ef',fractions:[0,1] as MixturePoint}].map(c=>({...c,position:mixturePosition(c.fractions)}));
 const polygon=state.region.vertices.map(mixturePosition),cursor=mixturePosition([q.co2Fraction,q.coFraction]);
 const reservoirs=[{id:'fuel',label:'CH₄',base:(portrait?[-3,10,0]:[-9,0,0]) as OxygenVector,remainingMmol:state.fuelRemainingMmol,maxMmol:2,colour:'#b7a1f0'},{id:'oxygen',label:'O₂',base:(portrait?[3,10,0]:[-4,0,0]) as OxygenVector,remainingMmol:state.oxygenRemainingMmol,maxMmol:5,colour:'#85d3e0'}].map(r=>({...r,height:6,radius:1,gaugeHeight:5*r.remainingMmol/r.maxMmol,
  cloud:Array.from({length:18},(_,i)=>({id:i,visible:r.remainingMmol>0,position:[r.base[0]+.6*Math.sin(i*2.4+displaySeconds*.15),r.base[1]+.6+4.6*(i+.5)/18,.6*Math.cos(i*2.4+displaySeconds*.15)] as OxygenVector})),
 }));
 const products=[{id:'co2',label:'CO₂',amountMmol:state.co2Mmol,colour:'#85dbc2'},{id:'co',label:'CO',amountMmol:state.coMmol,colour:'#b6a1ef'},{id:'carbon',label:'C reference',amountMmol:state.carbonMmol,colour:'#9eacbf'},{id:'water',label:'H₂O(g)',amountMmol:state.waterGasMmol,colour:'#7fcbe7'}].map((p,i)=>({...p,base:(portrait?[-4.5+i*3,-5,0]:[.4+i*2.5,0,0]) as OxygenVector,height:3*p.amountMmol/4,maxMmol:4}));
 const flowActive=q.conversion>0&&q.conversion<1&&state.extentMmol>0;
 const node:OxygenVector=portrait?[0,8,0]:[-1,1,0];
 const feeds=reservoirs.map(r=>({id:r.id,from:[r.base[0],r.base[1]+.5,0] as OxygenVector,to:node,colour:r.colour}));
 const flow=feeds.flatMap(p=>Array.from({length:4},(_,i)=>{const u=(displaySeconds*.3+i/4)%1;return{id:p.id+i,colour:p.colour,visible:flowActive,position:p.from.map((v,j)=>v+(p.to[j]-v)*u) as OxygenVector}}));
 return{state,origin,width,corners,polygon,cursor,reservoirs,products,feeds,flow,node,flowActive,
  bounds:{min:[portrait?-6.5:-12,portrait?-7:-3,-2] as OxygenVector,max:[portrait?6.5:12,portrait?19:14,3] as OxygenVector},
  scope:'The triangle is a carbon-allocation diagram, not a probability map. Green shows allocations that have enough supplied oxygen to convert all prepared methane within the stated family. Bar gauges share a 0–4 mmol scale and are conceptual product accounts, not selective physical collection traps or liquid levels. Reservoir side gauges encode remaining amount, not gas pressure/volume. Sparse gas dots and moving feed markers are explanatory, not literal molecular counts or reaction kinetics.'};
}
/** Inverse barycentric map used by both rendered boards. Outside clicks do
 * not silently choose an unrelated composition. */
export function oxygenMixtureAt(position:OxygenVector,portrait=false):MixturePoint|null{
 if(!position.every(Number.isFinite))return null;
 const origin=portrait?[-4,-1]:[1,4];
 let y=(position[1]-origin[1])/(8*Math.sqrt(3)/2),x=(position[0]-origin[0])/8-.5*y;
 const epsilon=1e-12;
 if(x< -epsilon||y< -epsilon||x+y>1+epsilon)return null;
 x=Math.max(0,Math.min(1,x));y=Math.max(0,Math.min(1-x,y));
 // Pointer selection has a stated one-part-per-million allocation resolution.
 // Integer snapping also keeps a decimal edge such as 0.7 + 0.3 exactly valid.
 const ix=Math.round(x*1e6),iy=Math.min(1e6-ix,Math.round(y*1e6));
 return[ix/1e6,iy/1e6];
}
export const oxygenBudgetGuideDuration=180;
export function oxygenBudgetGuide(seconds:number){
 if(!Number.isFinite(seconds)||seconds<0||seconds>180)throw new RangeError('Guide time 0–180 seconds');
 let inputs:OxygenBudgetInputs,caption:string;
 if(seconds<15){inputs={...defaultOxygenBudget,oxygenMmol:.5+2*seconds/15,co2Fraction:1,coFraction:0,conversion:0};caption='Inspect fresh preparation budgets before any reaction. The green full-conversion region grows with available oxygen; the chosen allocation stays explicit.';}
 else if(seconds<60){inputs={...defaultOxygenBudget,oxygenMmol:.5,co2Fraction:1,coFraction:0,conversion:Math.min(1,(seconds-15)/30)};caption='New oxygen-poor reference batch: selecting the CO₂ channel permits only 0.25 mmol methane to react. The remaining 0.75 mmol methane is recorded, not silently converted.';}
 else if(seconds<110){inputs={...defaultOxygenBudget,conversion:Math.max(0,Math.min(1,(seconds-70)/30))};caption='New 1 mmol methane / 1.5 mmol oxygen batch, explicitly allocating reacted carbon to CO. At full permitted conversion: 1 mmol CO and 2 mmol gas water, releasing 519.312 J of reference heat.';}
 else if(seconds<165){inputs={...defaultOxygenBudget,co2Fraction:.5,coFraction:0,conversion:Math.max(0,Math.min(1,(seconds-120)/30))};caption='Same preparation, different selected allocation: 0.5 mmol CO₂ plus 0.5 mmol graphite-reference carbon and 2 mmol gas water. It uses the same oxygen but releases 605.537 J. Balances alone do not choose the real products.';}
 else{inputs={...defaultOxygenBudget,oxygenMmol:2.5,co2Fraction:1,coFraction:0,conversion:Math.min(1,(seconds-165)/10)};caption='New oxygen-rich reference batch: the selected complete channel leaves 0.5 mmol oxygen after full methane conversion. All allocations fit the budget, but that does not make every mixture a predicted real outcome.';}
 return{seconds,inputs,caption};
}
