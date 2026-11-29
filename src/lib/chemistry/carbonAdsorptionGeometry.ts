import{carbonAdsorptionState,defaultCarbonAdsorption,type CarbonAdsorptionInputs}from'./carbonAdsorption';
export type AdsorptionVector=[number,number,number];
export function carbonAdsorptionGeometry(raw:CarbonAdsorptionInputs,portrait=false,displaySeconds=0){
 if(!Number.isFinite(displaySeconds)||displaySeconds<0||displaySeconds>180)throw new RangeError('Explanation clock 0–180 seconds');
 const state=carbonAdsorptionState(raw),q=state.inputs,radius=3.5,area=Math.PI*radius*radius;
 const donorBase:AdsorptionVector=portrait?[0,18,0]:[-11,0,0],receiverBase:AdsorptionVector=portrait?[0,-6,0]:[10,0,0];
 const vessel=(id:string,base:AdsorptionVector,ml:number)=>({id,base,radius,height:14,liquidMl:ml,liquidHeight:ml/area});
 const donor=vessel('contact',donorBase,state.donorMl),receiver=vessel('filtrate',receiverBase,state.receiverMl);
 const pump:AdsorptionVector=portrait?[8.5,16,0]:[-1,2,0];
 const funnel:AdsorptionVector=[receiverBase[0],receiverBase[1]+18,0];
 const tube:AdsorptionVector[]=portrait?[[3.5,18.5,.8],pump,[7,16,.8],[0,16,.8],[0,14.2,.8]]:[[-7.5,.5,.8],pump,[-1,23,.8],[10,23,.8],[10,20.2,.8]];
 const flowing=q.transfer>0&&q.transfer<1;
 const stream=tube.slice(1).flatMap((end,j)=>Array.from({length:3},(_,i)=>{const a=tube[j],u=(displaySeconds*.3+i/3)%1;return{id:j*3+i,visible:flowing,position:a.map((n,axis)=>n+(end[axis]-n)*u)as AdsorptionVector}}));
 const drips=Array.from({length:4},(_,i)=>{const u=(displaySeconds*.7+i/4)%1,top=receiverBase[1]+14.1,bottom=receiverBase[1]+receiver.liquidHeight+.1;return{id:100+i,visible:flowing,position:[receiverBase[0],top+(bottom-top)*u,0]as AdsorptionVector}});
 const tilesOrigin:AdsorptionVector=portrait?[-8,26,0]:[-19,10,0];
 const siteTiles=Array.from({length:16},(_,i)=>({id:i,position:[tilesOrigin[0]+(i%4-1.5)*(portrait?.9:1.5),tilesOrigin[1]+(Math.floor(i/4)-1.5)*.75,.21]as AdsorptionVector,meanOccupancy:state.occupiedFraction}));
 const granules=Array.from({length:18},(_,i)=>({id:i,position:[donorBase[0]+2.4*Math.sin(i*2.4+displaySeconds*.12),donorBase[1]+donor.liquidHeight*(.25+.5*(i+.5)/18),2*Math.cos(i*2.4+displaySeconds*.12)]as AdsorptionVector,scale:Math.min(Math.cbrt(state.donorCarbonG/5)*.45,donor.liquidHeight*.2),visible:state.donorCarbonG>0&&state.donorMl>0}));
 const retained=Array.from({length:18},(_,i)=>({id:i,position:[funnel[0]+ .8*Math.sin(i*2.4),funnel[1]-.85+.15*Math.floor(i/6), .8*Math.cos(i*2.4)]as AdsorptionVector,scale:Math.cbrt(state.filterCarbonG/5)*.35,visible:state.filterCarbonG>0}));
 const relativeDye=q.initialMgL===0?0:state.concentrationMgL/100;
 return{state,donor,receiver,pump,funnel,tube,stream,drips,flowing,siteTiles,tilesOrigin,granules,retained,relativeDye,
  stirrerAngle:displaySeconds*2,stirrerActive:q.transfer===0&&q.minutes>0&&state.donorMl>0,
  bounds:{min:(portrait?[-12,-12,-5]:[-23,-6,-4])as AdsorptionVector,max:(portrait?[12,38,5]:[19,24,4])as AdsorptionVector},
  scope:'Vessel dimensions use centimetres: liquid height is volume in mL divided by πr² in cm², with r=3.5 cm. Liquid volume ignores carbon displacement. Granules/pile sizes are qualitative inventory encodings, not calibrated bulk density or literal particle counts. The magnifier shows mean model site occupancy, not a micrograph or counted molecules. A visible metered pump explains delivery to the funnel; transfer fraction is prescribed, not a pump-head or hydraulic-flow prediction. Filtering freezes the chosen contact snapshot and retains all carbon ideally.'};
}
export const carbonAdsorptionGuideDuration=180;
export function carbonAdsorptionGuide(seconds:number){
 if(!Number.isFinite(seconds)||seconds<0||seconds>180)throw new RangeError('Guide time 0–180 seconds');
 let inputs:CarbonAdsorptionInputs,caption:string;
 if(seconds<65){inputs={...defaultCarbonAdsorption,minutes:Math.min(30,Math.max(0,(seconds-5)/60*30)),transfer:0};caption='Prepare the finite dye/carbon batch. Stir and follow dye moving from solution into the selected surface-site account. The reference approaches a finite equilibrium; dye is transferred, not destroyed.';}
 else if(seconds<115){inputs={...defaultCarbonAdsorption,minutes:30,transfer:(seconds-65)/50};caption='Stop contact at 30 model minutes and transfer that snapshot through the ideal filter. Track remaining donor liquid/dye and carbon, clear receiver liquid/dye, and filter-retained carbon with its adsorbed dye.';}
 else if(seconds<130){inputs={...defaultCarbonAdsorption,minutes:30,transfer:1};caption='Read the clear-filtrate model only after separation. Dissolved dye remains; the carbon retains a separate amount. The illustrative optical reading is not a drinking-water safety result.';}
 else if(seconds<150){inputs={...defaultCarbonAdsorption,carbonG:0,minutes:30,transfer:(seconds-130)/20};caption='Fresh no-carbon control: filtration alone does not remove the dissolved dye in this ideal model. Compare the clear receiver concentration with the original preparation.';}
 else{inputs={...defaultCarbonAdsorption,carbonG:2,minutes:Math.min(30,(seconds-150)*2),transfer:seconds<165?0:(seconds-165)/15};caption='Fresh larger-carbon-dose comparison: keep volume and initial concentration fixed. More available reference sites lower the selected endpoint concentration, while the total dye inventory still closes.';}
 return{seconds,inputs,caption};
}
