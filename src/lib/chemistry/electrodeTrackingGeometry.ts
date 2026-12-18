import{electrodeTrackingConstants as K,electrodeTrackingState,type ElectrodeTrackingInputs}from'./electrodeTracking';
export type ElectrodeVector=[number,number,number];
function along(path:ElectrodeVector[],u:number):ElectrodeVector{const lens=path.slice(1).map((p,i)=>Math.hypot(...p.map((v,j)=>v-path[i][j])));let d=u*lens.reduce((a,b)=>a+b,0);for(let i=0;i<lens.length;i++){if(d<=lens[i]||i===lens.length-1){const f=lens[i]?d/lens[i]:0;return path[i].map((v,j)=>v+(path[i+1][j]-v)*f)as ElectrodeVector}d-=lens[i]}return path[0]}
/** Dry reference pistons are separate from the schematic reaction cell. Fixed 250mL calibration. */
export function electrodeTrackingGeometry(inputs:ElectrodeTrackingInputs,portrait=false){
 const state=electrodeTrackingState(inputs),capacityMl=250,height=4,bottom=portrait?-1.5:-1.2,leftX=portrait?-1.65:-3,rightX=portrait?1.65:3,cellBottom=portrait?-4.8:-2.3,cellTop=cellBottom+1.1;
 const collectors=([{id:'left',x:leftX,inventory:state.left,negative:state.leftNegative,sign:-1},{id:'right',x:rightX,inventory:state.right,negative:!state.leftNegative,sign:1}]as const).map(p=>{const gasHeight=p.inventory.volumeMl/capacityMl*height,h2Height=p.inventory.h2Mol*K.R*inputs.gasK/(inputs.gasKPa*1000)*1e6/capacityMl*height,o2Height=gasHeight-h2Height,path:ElectrodeVector[]=[[p.sign*.65,cellTop,0],[p.sign*.65,cellTop+.2,0],[p.sign*(portrait?3.15:4.5),cellTop+.2,0],[p.sign*(portrait?3.15:4.5),bottom,0],[p.x,bottom,0]];return{...p,bottom,top:bottom+height,gasHeight,h2Height,o2Height,interfaceY:bottom+gasHeight,h2Bottom:bottom,role:p.negative?'cathode':'anode',path}});
 const cues=state.active?collectors.flatMap(p=>Array.from({length:7},(_,i)=>({id:`${p.id}-${i}`,side:p.id,product:p.negative?'H2':'O2',position:along(p.path,(inputs.seconds/8+i/7)%1)}))):[];
 const switchTeachingS=60+120*inputs.switchFraction,frame=portrait?{left:-3.7,right:3.7,bottom:-6,top:6.5}:{left:-6,right:6,bottom:-4.4,top:5.5};
 return{state,capacityMl,height,bottom,collectors,cues,switchTeachingS,frame,cellBottom,cellTop,wireY:portrait?4.7:4.2,sourceY:portrait?5.4:4.9};
}
