import {doubleDisplacementInventory} from './doubleDisplacementInventory';
import {type DoubleDisplacementInputs} from './doubleDisplacement';
export type PrecipitationVector=[number,number,number];
export function doubleDisplacementGeometry(inputs:DoubleDisplacementInputs,portrait=false){
 const state=doubleDisplacementInventory(inputs),t=state.inputs.seconds;
 const liquidHeight=state.litres*1000/150*3;
 const colour=state.inputs.programme==='lead'?'#f5cb39':'#eef2eb';
 const stockX=portrait?1.75:3.5,stockY=portrait?5:3;
 const stocks=[{id:'A',x:-stockX,initialMl:inputs.volumeAml,fraction:state.deliveryA,start:30,end:90},{id:'B',x:stockX,initialMl:inputs.volumeBml,fraction:state.deliveryB,start:60,end:180}].map(v=>({...v,y:stockY,radius:Math.sqrt((60/150)*(1.45**2*3)/2.6),remainingMl:v.initialMl*(1-v.fraction),height:v.initialMl*(1-v.fraction)/60*2.6,active:inputs.contact&&t>v.start&&t<v.end}));
 const streams=stocks.flatMap(v=>v.active?Array.from({length:16},(_,j)=>{const phase=(t*.62+j/16)%1;const a:PrecipitationVector=[v.x,stockY+.02,0],corner:PrecipitationVector=[v.x<0?-1:1,stockY+.02,0],end:PrecipitationVector=[v.x<0?-1:1,liquidHeight+.04,0];const u=phase<.65?phase/.65:(phase-.65)/.35,from=phase<.65?a:corner,to=phase<.65?corner:end;return{id:`${v.id}-${j}`,stock:v.id,position:from.map((n,k)=>n+(to[k]-n)*u)as PrecipitationVector}}):[]);
 // At most 96 visible proxies. Grain volume scales with represented solid mass;
 // a nonzero but trace equilibrium extent must not create a full-sized cloud.
 const count=state.solidG<=1e-15?0:Math.max(1,Math.min(96,Math.ceil(state.solidG*140)));
 const radius=count?Math.min(.09,Math.cbrt(state.solidG/count)*.17):0;
 const settledRatio=state.solidG>0?state.settledG/state.solidG:0;
 const grains=Array.from({length:count},(_,j)=>{
  const a=j*2.3999632297,r=Math.sqrt((j+.5)/count)*1.2,x=r*Math.cos(a),z=r*Math.sin(a);
  const height=radius+(.1+((j*.61803398875)%1)*.8)*Math.max(0,liquidHeight-2*radius);
  const settleWeight=Math.max(0,Math.min(1,settledRatio*count-j));
  const wobble=(1-settleWeight)*.055*Math.sin(t*.9+j);
  return{id:j,radius,settleWeight,position:[x+wobble,height*(1-settleWeight)+radius*settleWeight,z]as PrecipitationVector};
 });
 return{state,liquidHeight,colour,stocks,streams,grains,frame:portrait?{left:-3.1,right:3.1,bottom:-.9,top:8.7}:{left:-5.2,right:5.2,bottom:-1.1,top:6.6}};
}
