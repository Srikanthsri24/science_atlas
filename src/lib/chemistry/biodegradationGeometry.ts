import{biodegradationState,defaultBiodegradation,type BiodegradationInputs}from'./biodegradation';
export type BioVector=[number,number,number];
export function biodegradationGeometry(raw:BiodegradationInputs,portrait=false,displaySeconds=0){
 if(!Number.isFinite(displaySeconds)||displaySeconds<0||displaySeconds>180)throw new RangeError('Explanation clock 0–180 seconds');
 const state=biodegradationState(raw),q=state.inputs;
 const vessels=state.lanes.map((lane,i)=>{
  const base:BioVector=portrait?[0,i===0?11:-3,0]:[i===0?-6:6,0,0];
  const pos=(x:number,y:number,z=0):BioVector=>[base[0]+x,base[1]+y,z];
  const fraction=(n:number)=>q.initialCarbonMg===0?0:n/q.initialCarbonMg;
  const coarseScale=Math.cbrt(fraction(lane.coarseMgC));
  const fineScale=Math.cbrt(fraction(lane.fineMgC));
  const biomassScale=Math.cbrt(fraction(lane.biomassMgC));
  // A fixed set of illustrative marks changes total encoded volume with the
  // carbon pool. Its count is neither measured particles nor microorganisms.
  const coarse=Array.from({length:6},(_,j)=>({id:j,position:pos(-.8+(j%3)*.8,.7+Math.floor(j/3)*.7,.35*Math.sin(j*1.7)),scale:.45*coarseScale}));
  const fine=Array.from({length:24},(_,j)=>({id:j,position:pos(1.1*Math.sin(j*2.4),.6+2.4*(j+.5)/24,.85*Math.cos(j*2.4)),radius:.13*fineScale}));
  const biomass=Array.from({length:10},(_,j)=>({id:j,position:pos(.9*Math.cos(j*2.1),1+2*(j+.5)/10,.8*Math.sin(j*2.1)),radius:.16*biomassScale}));
  const inlet=[pos(-4,5.5),pos(-.9,5.5),pos(-.9,.7)];
  const outlet=[pos(.9,4.5),pos(.9,5.5),pos(3.7,5.5),pos(3.7,2.5)];
  const flow=outlet.slice(1).flatMap((end,index)=>Array.from({length:3},(_,j)=>{const start=outlet[index],u=(displaySeconds*.4+j/3)%1;return{id:index*3+j,position:start.map((v,axis)=>v+(end[axis]-v)*u)as BioVector}}));
  const pools=[{id:'coarse',label:'Coarse substrate',amount:lane.coarseMgC,colour:'#d5bd8e'},{id:'fine',label:'Fine substrate',amount:lane.fineMgC,colour:'#d5bd8e'},{id:'biomass',label:'New biomass',amount:lane.biomassMgC,colour:'#92d7bc'},{id:'respired',label:'CO₂ carbon',amount:lane.respiredMgC,colour:'#8ecfe3'}].map((p,j)=>({...p,base:pos(-2.2+j*1.5,-2.5),height:2*fraction(p.amount),maxMgC:q.initialCarbonMg}));
  return{lane,base,coarse,fine,biomass,inlet,outlet,flow,pools,trap:pos(3.7,0),gauge:pos(4.6,0),gaugeHeight:4*lane.grossCapturedMg/90,blankGaugeHeight:4*lane.blankMg/90};
 });
 return{state,vessels,bounds:{min:(portrait?[-6,-7,-3]:[-12,-4,-3])as BioVector,max:(portrait?[6,19,3]:[12,8,3])as BioVector},
  scope:'Piece and microbe marks are qualitative carbon-pool encodings, not measured counts, material morphology or microscopic footage. Vessel liquid volume is fixed. The downstream 0–90 mg CO₂ side gauge is a conceptual mass account, not an absorbent liquid level or gas volume. The four lower bars account for material-derived carbon on the same initial-carbon scale. Background CO₂ is external to that material carbon balance.'};
}
export const biodegradationGuideDuration=180;
export function biodegradationGuide(seconds:number){
 if(!Number.isFinite(seconds)||seconds<0||seconds>180)throw new RangeError('Guide time 0–180 seconds');
 let inputs:BiodegradationInputs,caption:string;
 if(seconds<60){inputs={...defaultBiodegradation,days:seconds};caption='Paired active references: follow substrate carbon into new biomass and respiratory CO₂. A smaller visible piece is not the same observation as carbon mineralization. The selected rates are illustrative, not measured product lifetimes.';}
 else if(seconds<120){inputs={...defaultBiodegradation,days:seconds-60,activity:0,fragmentDay:.15};caption='Fresh biological-activity-off comparison: physical fragmentation redistributes coarse carbon into fine carbon while respiratory CO₂ stays zero. The trap can still register the separate matched background.';}
 else{inputs={...defaultBiodegradation,days:seconds-120,fragmentDay:0,capture:.6,blankMgDay:.15};caption='Fresh active comparison without physical fragmentation: biological conversion still occurs. Separate captured sample CO₂ from background, then use the known model capture factor. Blank subtraction alone cannot correct uncaptured CO₂.';}
 return{seconds,inputs,caption};
}
