import { combustionState, combustionReference as k, defaultCombustionControl, type CombustionInputs } from './combustionTriangle';
export type CombustionVector=[number,number,number];
export function combustionGeometry(raw:CombustionInputs,portrait=false){
 const state=combustionState(raw),control=state.inputs.history.at(-1)||defaultCombustionControl,time=state.elapsedS;
 const fuelBase:CombustionVector=portrait?[-3.2,8,0]:[-8,0,0],oxygenBase:CombustionVector=portrait?[3.2,8,0]:[8,0,0],burnerBase:CombustionVector=[0,0,0];
 const reservoirs=[
  {id:'fuel',label:'CH4 demand reservoir',base:fuelBase,maxMmol:2,remainingMol:state.fuelRemainingMol,gate:control.fuelGate,colour:'#bba1ef'},
  {id:'oxygen',label:'O2 demand reservoir',base:oxygenBase,maxMmol:4,remainingMol:state.oxygenRemainingMol,gate:control.oxygenGate,colour:'#83cdd8'},
 ].map(r=>({...r,radius:1.2,height:7,fraction:r.remainingMol*1000/r.maxMmol,gaugeBase:[r.base[0]+(r.id==='fuel'?-1.65:1.65),r.base[1]+.4,0]as CombustionVector,
  gaugeHeight:6*r.remainingMol*1000/r.maxMmol,
  // Sparse dots indicate the continued presence of stored gas, not molecule
  // counts, density, pressure or a liquid-like fill height.
  cloud:Array.from({length:18},(_,i)=>({id:i,visible:r.remainingMol>0,position:[r.base[0]+.72*Math.sin(i*2.399),r.base[1]+.6+(i+.5)/18*5.7,.6*Math.cos(i*2.399)]as CombustionVector})),
 }));
 const paths=reservoirs.map(r=>({id:r.id,points:(portrait?[[r.base[0],r.base[1]+2,0],[r.base[0],4,0],[r.id==='fuel'?-1:1,1.4,0],[0,1.4,0]]:[[r.base[0]+(r.id==='fuel'?1.2:-1.2),2,0],[r.id==='fuel'?-3:3,2,0],[r.id==='fuel'?-1:1,1.4,0],[0,1.4,0]])as CombustionVector[],valve:(portrait?[r.base[0],5,0]:[r.id==='fuel'?-4.8:4.8,2,0])as CombustionVector,angle:r.gate?0:Math.PI/2}));
 const onPath=(points:CombustionVector[],fraction:number):CombustionVector=>{
  const lengths=points.slice(1).map((p,i)=>Math.hypot(...p.map((v,j)=>v-points[i][j]))),total=lengths.reduce((a,b)=>a+b,0);let distance=fraction*total;
  for(let i=0;i<lengths.length;i++){if(distance<=lengths[i]||i===lengths.length-1)return points[i].map((v,j)=>v+(points[i+1][j]-v)*distance/lengths[i])as CombustionVector;distance-=lengths[i];}
  throw new Error('Demand path has no length');
 };
 const feedMarkers=paths.flatMap(path=>Array.from({length:5},(_,i)=>({id:path.id+i,source:path.id,visible:state.burning,position:onPath(path.points,(time*.35+i/5)%1)})));
 const flame=Array.from({length:17},(_,i)=>{
  const u=i/16,shift=.1*u*Math.sin(time*9+u*5),radius=(.48*(1-u)+.035)*(1+.1*Math.sin(time*13+u*8));
  return {u,position:[shift,1.55+u*3.2,0]as CombustionVector,radius,visible:state.burning};
 });
 const energyFraction=state.bodyJ/30,thresholdFraction=state.thresholdJ/30;
 return {state,control,reservoirs,paths,feedMarkers,flame,burnerBase,energyFraction,thresholdFraction,
  node:[0,.7,.5]as CombustionVector,igniter:[-1.4,1.5,.6]as CombustionVector,coolingPlate:[2,1,1.5]as CombustionVector,
  ignitionActive:control.ignitionW>0,ignitionPulse:control.ignitionW>0?.55+.45*Math.sin(time*25)**2:0,
  nodeGlow:Math.max(0,Math.min(1,state.bodyJ/20)),passiveLossW:k.passiveWk*state.bodyJ/k.bodyJK,additionalCoolingW:control.coolingWk*state.bodyJ/k.bodyJK,
  limits:{min:[portrait?-6.5:-12,-3,-2]as CombustionVector,max:[portrait?6.5:12,portrait?18:10,3]as CombustionVector},
  scope:'Reservoir side gauges encode remaining mmol against fixed 2/4 mmol scales, not gas volume or pressure; gas dots are qualitative presence markers. Demand paths have no material hold-up. Flow markers and flame flicker are explanatory visual signs, not molecular trajectories, CFD, spectroscopy or calibrated heat radiation. Flame visibility follows the computed selected reaction state; warm-node glow can remain after extinction. The thermal-node reading is not flame temperature.'};
}
