import {molarBasisState,type MolarBasisInputs} from './molarBasis';
export type FormulaBenchPoint=[number,number,number];
/** Apparatus dimensions are schematic. Aggregate volume encodes normalized mass, not density. */
export function molarBasisGeometry(inputs:MolarBasisInputs){
 const state=molarBasisState(inputs),t=state.inputs.seconds;
 const source:FormulaBenchPoint=[-3.4,3,0],receiver:FormulaBenchPoint=[-1.4,1.05,0];
 const packets:{position:FormulaBenchPoint;progress:number}[]=[];
 // A continuous stream of representative packets, each with the model's 0.8 s transit.
 // There are no literal atom counts or implied sampling of the supplied purity.
 if(state.inputs.massG>0)for(let i=0;i<24;i++){
  const first=30+i*.8/24;if(t<first)continue;
  const age=(t-first)%.8,born=t-age;
  if(born>=30&&born<120){const u=age/.8;packets.push({progress:u,position:[source[0]+(receiver[0]-source[0])*u,source[1]+(receiver[1]-source[1])*u*u,0]});}
 }
 const nonempty=state.inputs.massG>0;
 const sourceFraction=nonempty?1-state.releasedFraction:0,receivedFraction=nonempty?state.arrivedFraction:0;
 return {state,source,receiver,packets,sourceFraction,receivedFraction,
  sourceAggregateScale:Math.cbrt(sourceFraction),receivedAggregateScale:Math.cbrt(receivedFraction),
  formulaBars:state.components.map((c,i)=>({...c,position:[2.3,.7+i*.75,0] as FormulaBenchPoint,
   fullWidth:3.2*c.contributionGmol/state.form.molarMassGmol,
   assembledWidth:3.2*c.displayContributionGmol/state.form.molarMassGmol})),
  materialColor:state.inputs.specimen==='pentahydrate'?'#56b9df':state.inputs.specimen==='sulfate'?'#cedee6':state.inputs.specimen==='water'?'#68c6e5':'#eee6d7'};
}
