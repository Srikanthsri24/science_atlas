import{serialDilutionState,type SerialDilutionInputs}from './serialDilution';
const lerp=(a:number,b:number,t:number)=>a+(b-a)*Math.max(0,Math.min(1,t));
export const serialTubeX=(stage:number)=>-5+4*(stage-1);
export const serialSurface=(ml:number)=>.25+ml/60*5.5;
export function serialDilutionGeometry(raw:SerialDilutionInputs){const s=serialDilutionState(raw),stage=s.activeStage,index=stage===null?null:stage-1,p=index===null?null:s.progress[index];let x=-11,y=10.5,visible=false;
 if(p&&stage!==null){const source=stage===1?-10:serialTubeX(stage-1),dest=serialTubeX(stage),sourceVolume=stage===1?s.stockVolumeMl:s.tubes[stage-2].volumeMl,sourceY=stage===1?.25+sourceVolume/120*7:serialSurface(sourceVolume),t=p.local;visible=t<38;
 if(t<3){x=source;y=lerp(10.5,sourceY-.08,t/3)}else if(t<10){x=source;y=sourceY-.08}else if(t<12){x=source;y=lerp(sourceY-.08,10.5,(t-10)/2)}else if(t<14){x=lerp(source,dest,(t-12)/2);y=10.5}else if(t<15){x=dest;y=lerp(10.5,7.5,t-14)}else if(t<24.5){x=dest;y=7.5}else if(t<26){x=dest;y=lerp(7.5,10.5,(t-24.5)/1.5)}else if(t<34){x=dest;y=10.5}else{x=lerp(dest,15,(t-34)/4);y=10.5}}
 const transfer=index===null?null:s.transfers[index],recipient=index===null?null:s.tubes[index],drops=transfer&&transfer.inFlightMl>0&&recipient?Array.from({length:6},(_,i)=>{const fraction=((raw.seconds*2+i/6)%1);return{x,y:lerp(7.5,serialSurface(recipient.volumeMl),fraction)}}):[];
 return{s,pipette:{x,y,visible,volumeMl:transfer?.pipetteMl??0},drops,tubes:s.tubes.map(t=>({...t,x:serialTubeX(t.stage),lowerHeight:t.lowerMl/60*5.5,upperHeight:t.upperMl/60*5.5,surfaceY:serialSurface(t.volumeMl),mixing:t.progress.local>=26&&t.progress.local<34&&raw.mixCompletion>0}))};}
