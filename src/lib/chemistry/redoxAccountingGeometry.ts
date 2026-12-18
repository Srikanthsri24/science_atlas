import{redoxState,type RedoxInputs}from'./redoxAccounting';
export type RedoxVector=[number,number,number];
export function redoxGeometry(inputs:RedoxInputs,portrait=false){
 const state=redoxState(inputs),t=state.inputs.seconds,tubeY=portrait?3.8:2.8;
 const stock={outletX:portrait?-1.6:-4,y:portrait?6.4:2.8,direction:portrait?1:-1,capacityMl:1500,length:2.4};
 const pistonX=stock.outletX+stock.direction*state.stockGasReferenceMl/stock.capacityMl*stock.length;
 const collector={x:portrait?0:5.2,y:portrait?.1:.3,capacityG:state.channel.product==='CO2'?2:.5};
 const collectorHeight=2*state.collectedProductG/collector.capacityG;
 const previous=redoxState({...inputs,seconds:Math.max(0,t-.05)}),converting=t>60&&t<180&&state.extentMol>previous.extentMol;
 const gasMoving=t>60&&t<180&&inputs.gasMol>0;
 const collecting=t>180&&t<210&&state.productMol>0&&inputs.collection>0;
 const inlet:RedoxVector[] = portrait?[[stock.outletX,stock.y,0],[-3.7,stock.y,0],[-3.7,tubeY,0],[-3.3,tubeY,0]]:[[stock.outletX,stock.y,0],[-3.3,tubeY,0]];
 const gasPath:RedoxVector[]=[...inlet,[3.3,tubeY,0]];
 const productPath:RedoxVector[]=[[.3,tubeY,.1],[3.3,tubeY,.1],[portrait?3.7:5.2,tubeY,.1]];
 const collectionPath:RedoxVector[]=portrait?[[3.7,tubeY,.1],[3.7,.7,.1],[.5,.7,.1]]:[[5.2,tubeY,.1],[5.2,collector.y+.7,.1]];
 const interpolate=(path:RedoxVector[],u:number):RedoxVector=>{const lengths=path.slice(1).map((p,j)=>Math.hypot(...p.map((n,k)=>n-path[j][k]))),total=lengths.reduce((a,b)=>a+b,0);let remaining=u*total;for(let j=0;j<lengths.length;j++){if(remaining<=lengths[j]||j===lengths.length-1){const f=lengths[j]>0?remaining/lengths[j]:0;return path[j].map((n,k)=>n+(path[j+1][k]-n)*f)as RedoxVector}remaining-=lengths[j]}return path.at(-1)!};
 const cues=(kind:'gas'|'product'|'collection',moving:boolean,path:RedoxVector[],count:number)=>moving?Array.from({length:count},(_,j)=>({id:`${kind}-${j}`,kind,position:interpolate(path,(t*.14+j/count)%1)})):[];
 const transferCues=[...cues('gas',gasMoving,gasPath,18),...cues('product',converting,productPath,8),...cues('collection',collecting,collectionPath,8)];
 // Equal-mass sample proxies. Radius cubed scales with the represented phase
 // mass; this is not a density, porosity or crystal-morphology measurement.
 const pellets=Array.from({length:24},(_,j)=>{const phase=j<12?'oxide':'metal',k=j%12,x=(phase==='oxide'?-1.2:.3)+(k%4)*.3,z=(Math.floor(k/4)-1)*.23;
  const oxideRadius=phase==='oxide'?.16*Math.cbrt(state.oxideRemainingG/2):0,metalRadius=phase==='metal'?.16*Math.cbrt(state.metalG/2):0;
  return{id:j,phase,x,z,y:tubeY-.35+oxideRadius+metalRadius,oxideRadius,metalRadius};
 });
 const electronCount=state.extentMol>0?state.channel.electrons:0;
 const electronGlyphs=Array.from({length:electronCount},(_,j)=>{const u=converting?(t*.15+j/Math.max(1,electronCount))%1:1;return{id:j,position:(converting?(portrait?[(j%2)*.25,2.55-1.3*u,0]:[-2.6+5.2*u,.8+(j%2)*.3,0]):(portrait?[-.5+(j%3)*.5,1.2+Math.floor(j/3)*.35,0]:[2.2+(j%3)*.4,.7+Math.floor(j/3)*.4,0]))as RedoxVector}});
 return{state,tubeY,stock,pistonX,collector,collectorHeight,pellets,inlet,gasPath,productPath,collectionPath,transferCues,electronGlyphs,converting,collecting,gasMoving,
  oxideColor:state.channel.oxide==='Fe2O3'?'#98513c':'#25282e',metalColor:state.channel.metal==='Fe'?'#a4b0ba':'#ce8957',
  frame:portrait?{left:-4.4,right:4.4,bottom:-1.1,top:8.3}:{left:-7.6,right:6.5,bottom:-1.1,top:5.4},
  boatFrame:{left:-1.65,right:1.65,bottom:tubeY-1.1,top:tubeY+1.1},electronFrame:portrait?{left:-3,right:3,bottom:-3.6,top:5.5}:{left:-4.8,right:4.8,bottom:-1.25,top:3.95}};
}
