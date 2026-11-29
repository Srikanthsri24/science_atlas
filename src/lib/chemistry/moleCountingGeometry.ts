/** Schematic apparatus units: fill/aggregate scale represents normalized mass inventory, never calibrated volume. */
import{moleCountingState,type MoleCountingInputs}from'./moleCounting';
export type MolePoint=[number,number,number];
export function moleCountingGeometry(inputs:MoleCountingInputs){
 const state=moleCountingState(inputs),t=inputs.seconds;
 return{state,samples:state.samples.map((s,i)=>{
 const z=i===0?-2.2:2.2,source:MolePoint=[-3.4,2.35,z],receiver:MolePoint=[-1.4,.98,z],packets:{position:MolePoint;age:number}[]=[];
 for(let j=0;j<24;j++){const first=30+j*.75/24;if(t<first||s.sourceZero)continue;const age=(t-first)%.75,born=t-age;if(born>=30&&born<110){const u=age/.75;packets.push({age,position:[source[0]+(receiver[0]-source[0])*u,source[1]+(receiver[1]-source[1])*u*u,z]})}}
 const sourceFraction=s.sourceZero?0:1-state.releasedFraction,receivedFraction=s.sourceZero?0:state.arrivedFraction;
 return{reference:s.reference,source,receiver,z,packets,sourceFraction,receivedFraction,sourceAggregateScale:Math.cbrt(sourceFraction),receivedAggregateScale:Math.cbrt(receivedFraction),color:s.materialId==='copper'?'#c28555':s.materialId==='carbon'?'#354451':s.materialId==='water'?'#49b9e0':'#eee5db',entityCenter:[2.7,1.1,z]as MolePoint,entityEmphasis:t>=145&&t<165};
 })};
}
