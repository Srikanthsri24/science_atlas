import{defaultOilCleanup,oilCleanupState,validateOilCleanup,type OilCleanupInputs}from './oilCleanup';
import{heightForTiltedVolume,horizontalBeakerCap,tiltForPourVolume}from './tiltedBeaker';
export type CleanupVector=[number,number,number];
/** Presentation pose is separate from chemistry; stream motion requires an explicit running pour. */
export function oilCleanupGeometry(raw:OilCleanupInputs,portrait=false,displaySeconds=0,preTilt=0,pouring=false){
 if(!Number.isFinite(displaySeconds)||displaySeconds<0||displaySeconds>180||!Number.isFinite(preTilt)||preTilt<0||preTilt>1)throw new RangeError('Presentation time 0–180 s and preparatory tilt 0–1 required');
 const state=oilCleanupState(raw),q=state.inputs;
 if(preTilt>0&&q.pickup!==1)throw new RangeError('Recover material before tilting');
 if(pouring&&(q.pickup!==1||q.pourMl===0))throw new RangeError('A running pour requires recovered material and positive poured volume');
 const radius=3,height=10,area=Math.PI*radius**2;
 const donorBase:CleanupVector=portrait?[-4,24,0]:[-8,15,0];
 const receiverBase:CleanupVector=portrait?[6.3,9,0]:[2.3,0,0];
 const balanceBase:CleanupVector=portrait?[-4,-4,0]:[-17,0,0];
 const donorMl=state.donorWaterMl+state.donorOilMl;
 const angle=q.pourMl>0?tiltForPourVolume(donorMl):preTilt*tiltForPourVolume(state.availableMl);
 const c=angle===Math.PI/2?0:Math.cos(angle),s=Math.sin(angle);
 const world=(p:CleanupVector):CleanupVector=>[donorBase[0]+p[0]*c+p[1]*s,donorBase[1]+p[1]*c-p[0]*s,p[2]];
 const waterLevel=heightForTiltedVolume(state.donorWaterMl,angle),totalLevel=heightForTiltedVolume(donorMl,angle);
 const cap=(level:number)=>horizontalBeakerCap(angle,level).map(p=>[p[0]+donorBase[0],p[1]+donorBase[1],p[2]]as CleanupVector);
 const lip=world([radius,height,0]);
 const receiverWaterHeight=state.receiverWaterMl/area,receiverTotalHeight=(state.receiverWaterMl+state.receiverOilMl)/area;
 const receiverSurface:CleanupVector=[lip[0],receiverBase[1]+receiverTotalHeight,0];
 const donor={base:donorBase,radius,height,angle,waterMl:state.donorWaterMl,oilMl:state.donorOilMl,totalMl:donorMl,
  waterLevel:waterLevel+donorBase[1],totalLevel:totalLevel+donorBase[1],waterCap:state.donorWaterMl>0?cap(waterLevel):[],oilCap:state.donorOilMl>0?cap(totalLevel):[],lip,
  rim:Array.from({length:65},(_,i)=>world([radius*Math.cos(i*Math.PI/32),height,radius*Math.sin(i*Math.PI/32)]))};
 const receiver={base:receiverBase,radius,height,waterMl:state.receiverWaterMl,oilMl:state.receiverOilMl,waterHeight:receiverWaterHeight,totalHeight:receiverTotalHeight};
 // Lift vertically out of the glass before crossing to the weighing platform.
 const initialY=donorBase[1]+state.availableMl/area+.15,clearY=donorBase[1]+height+7,platformY=balanceBase[1]+3.2,p=q.pickup;
 let material:CleanupVector;
 if(p<.25)material=[donorBase[0],initialY+(clearY-initialY)*p/.25,0];
 else if(p<.65)material=[donorBase[0]+(balanceBase[0]-donorBase[0])*(p-.25)/.4,clearY,0];
 else material=[balanceBase[0],clearY+(platformY-clearY)*(p-.65)/.35,0];
 const flowing=pouring&&state.actualPourMl>0&&donorMl>0;
 const stream=Array.from({length:12},(_,i)=>{const u=(displaySeconds*.7+i/12)%1;return{id:i,visible:flowing,position:[lip[0],lip[1]+(receiverSurface[1]-lip[1])*u,0]as CleanupVector};});
 return{state,donor,receiver,balanceBase,material,materialVisible:q.sorbentG>0&&q.pickup>0,materialScale:Math.cbrt(state.recoveredDryG/3),
  immersedMaterial:[donorBase[0],initialY,0]as CleanupVector,immersedMaterialVisible:state.immersedDryG>0,immersedMaterialScale:Math.cbrt(state.immersedDryG/3),
  coatingFraction:state.capacityOilG===0?0:state.retainedOilG/state.capacityOilG,flowing,stream,
  streamPhase:state.donorOilMl>0?'oil':'water',
  bounds:{min:(portrait?[-12,-8,-5]:[-23,-5,-5])as CleanupVector,max:(portrait?[13,44,5]:[13,33,5])as CleanupVector},
  scope:'Centimetre-scale cylindrical beakers: radius3cm,height10cm. Quasi-static horizontal oil/water interfaces conserve free-phase volumes during controlled top pouring; this is not a hydraulic rate or emulsion model. Material/attached-film displacement is omitted. Material scale/coating and stream beads are qualitative inventory cues, not literal surface area, particle counts or flow measurements. Pickup exits vertically above the rim before lateral travel. A held tilt cradle and weighing platform must support the shown apparatus.'};
}
export const oilCleanupGuideDuration=180;
export function oilCleanupGuide(seconds:number,preparation:OilCleanupInputs=defaultOilCleanup){
 if(!Number.isFinite(seconds)||seconds<0||seconds>180)throw new RangeError('Guide time 0–180 seconds');
 const base={...validateOilCleanup(preparation),pickup:0,pourMl:0},snapshot=oilCleanupState({...base,pickup:1});
 let inputs:OilCleanupInputs,caption:string,preTilt=0,pouring=false;
 if(seconds<60){inputs={...base,minutes:seconds/60*base.minutes};caption='Contact: oil is retained on the selected material surface. Follow the separate free-oil and retained-oil accounts; oil is transferred, not destroyed.';}
 else if(seconds<90){inputs={...base,pickup:(seconds-60)/30};caption='Recover the material: lift above the rim, then move to the balance. Recovered oil and water film leave the free liquid as separate conserved inventories.';}
 else if(seconds<105){inputs={...base,pickup:1};caption='Weigh only after complete recovery. Wet mass includes dry material, retained oil and water film. Subtract the water-film contribution before inferring the model oil mass.';}
 else if(seconds<125){inputs={...base,pickup:1};preTilt=(seconds-105)/20;caption='Prepare top decantation: tip the beaker slowly until the horizontal oil surface reaches the low rim. No liquid is transferred before that point.';}
 else if(seconds<155){inputs={...base,pickup:1,pourMl:snapshot.freeOilMl*(seconds-125)/30};preTilt=1;pouring=seconds>125;caption='Collect the upper oil layer first. The beaker tilts further as liquid leaves, while both phase boundaries remain horizontal. Track oil entering the receiver.';}
 else{inputs={...base,pickup:1,pourMl:snapshot.freeOilMl+10*(seconds-155)/25};preTilt=1;pouring=seconds<180;caption='Continue past the oil endpoint: water now enters and settles beneath the receiver oil. Over-pouring lowers the collected oil volume fraction; compare all oil and water accounts.';}
 return{seconds,inputs,caption,preTilt,pouring};
}
