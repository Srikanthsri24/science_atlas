/** Original paired bench geometry. Coordinates are visual reference units, not measured apparatus dimensions. */
import {fixedMassRatioState,type FixedMassRatioInputs} from './fixedMassRatio';
export type RatioPoint=[number,number,number];
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
export function fixedRatioGeometry(inputs:FixedMassRatioInputs){
 const state=fixedMassRatioState(inputs),t=inputs.seconds;
 // Travel is a prescribed rigid translation: each boat remains attached to its sample.
 const travel=t<15?0:t<30?clamp((t-15)/15):t<165?1:t<185?1-clamp((t-165)/20):0;
 return {state,travel,samples:state.samples.map((s,i)=>{
 const z=i===0?-2.3:2.3;
 const balance:RatioPoint=[-4,0,z],tube:RatioPoint=[1,0,z];
 const boat:RatioPoint=[lerp(balance[0],tube[0],travel),.62,z];
 const initialScale=Math.cbrt(s.initialMassG/5);
 const oxideScale=s.initialMassG===0?0:initialScale*Math.cbrt(Math.max(0,1-s.reductionFraction));
 const copperScale=s.initialMassG===0?0:initialScale*Math.cbrt(Math.max(0,s.reductionFraction*63.546/79.545));
 // Water packet age is physical protocol time, so packet transit agrees with the 2 s inventory delay.
 // Representative markers are not a molecule count or gas-flow-rate measurement.
 const packets: {position:RatioPoint;age:number;captured:boolean}[]=[];
 for(let j=0;j<16;j++){
 const first=45+j*.125;
 if(t<first)continue;
 const age=(t-first)%2,born=t-age;
 if(s.initialMassG>0&&s.targetCompletion>0&&born>=45&&born<125){
 const u=age/2,captured=j/16<inputs.captureFraction;
 // Follow the visible tube and condenser elbow; uncaptured product exits a separate outlet.
 const position:RatioPoint=u<.35?[lerp(1,2.75,u/.35),.9,z]:u<.8?[lerp(2.75,4.6,(u-.35)/.45),.9,z]:captured?[4.6,lerp(.9,.15,(u-.8)/.2),z]:[lerp(4.6,5.5,(u-.8)/.2),.9,z];
 packets.push({age,captured,position});
 }
 }

 const glow=clamp((t-30)/15)*(1-clamp((t-125)/40));
 return {id:s.id,balance,tube,boat,oxideScale,copperScale,packets,glow,
 collector: [4.6,.5,z] as RatioPoint,
 collectionFill:Math.max(0,Math.min(1,s.waterCollectedG/(5*18.015/79.545))),
 readout:s.currentBalanceReadG,finalEligible:state.finalWeighEligible};
 })};
}
