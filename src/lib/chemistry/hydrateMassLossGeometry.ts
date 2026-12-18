import{hydrateMassLossState,type HydrateInputs}from'./hydrateMassLoss';
export type HydratePoint=[number,number,number];
export type HydrateFocus='whole'|'balance'|'heating'|'cooling';
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
export function hydrateLayout(portrait:boolean,focus:HydrateFocus='whole'){
 const positions:Record<Exclude<HydrateFocus,'whole'>,HydratePoint>=portrait?{balance:[0,8,0],heating:[0,3.8,0],cooling:[0,-.4,0]}:{balance:[-5,0,0],heating:[0,0,0],cooling:[5,0,0]};
 const points:HydratePoint[]=[];for(const key of['balance','heating','cooling']as const)if(focus==='whole'||focus===key){const p=positions[key];for(const x of(portrait&&focus==='whole'?[-3.8,3.8]:[-2.2,2.2]))for(const y of[-.6,4.5])for(const z of[-1.3,1.3])points.push([p[0]+x,p[1]+y,p[2]+z]);}
 const target:HydratePoint=focus==='whole'?[0,portrait?5:1.5,0]:[positions[focus][0],positions[focus][1]+1.5,0];
 const svgStations=portrait?{balance:{x:40,y:30},heating:{x:40,y:375},cooling:{x:40,y:720}}:{balance:{x:20,y:40},heating:{x:385,y:40},cooling:{x:750,y:40}};
 const p=focus==='whole'?null:svgStations[focus];return{positions,points,target,offset:[6,15,26]as HydratePoint,svgStations,viewBox:p?`${p.x-10} ${p.y-10} 370 340`:portrait?'0 0 430 1085':'0 0 1120 395'};
}
/** Continuous apparatus transport is choreography; dimensions are presentation units. */
export function hydrateMassLossGeometry(inputs:HydrateInputs,portrait=false){
 const state=hydrateMassLossState(inputs),layout=hydrateLayout(portrait),t=inputs.seconds,local=t<20?null:Math.min(45,(t-20)%45),after=t>=200;
 let from:'balance'|'heating'|'cooling'='balance';let to:'balance'|'heating'|'cooling'='balance',u=0;
 if(local!==null&&!after){if(local<3){from='balance';to='heating';u=local/3}else if(local<20){from='heating';to='heating'}else if(local<23){from='heating';to='cooling';u=(local-20)/3}else if(local<37){from='cooling';to='cooling'}else if(local<40){from='cooling';to='balance';u=(local-37)/3}}
 const smooth=u*u*(3-2*u),moving=from!==to,arc=Math.sin(Math.PI*smooth)*(portrait?3.2:.7),lerp=(a:number,b:number)=>a+(b-a)*smooth;
 const a=layout.positions[from],b=layout.positions[to];let position:HydratePoint=[lerp(a[0],b[0])+(portrait?Math.sin(Math.PI*smooth)*2.9:0),lerp(a[1],b[1])+1.45+arc,0];
 const sa=layout.svgStations[from],sb=layout.svgStations[to];let svgPosition={x:lerp(sa.x,sb.x)+175+(portrait?Math.sin(Math.PI*smooth)*130:0),y:lerp(sa.y+({balance:162,heating:158,cooling:151}[from]),sb.y+({balance:162,heating:158,cooling:151}[to]))-arc*(portrait?82:40)};
 if(portrait&&moving){
  const ease=(v:number)=>{const p=clamp(v);return p*p*(3-2*p)},out=ease(u/.2),across=ease((u-.2)/.6),inside=ease((u-.8)/.2),side=out*(1-inside),lift=out*(1-inside);
  position=[3.1*side,a[1]+(b[1]-a[1])*across+1.45+lift,0];
  const base={balance:162,heating:158,cooling:151},y0=sa.y+base[from],y1=sb.y+base[to];
  svgPosition={x:sa.x+175+130*side,y:y0+(y1-y0)*across-70*lift};
 }
 const previous=hydrateMassLossState({...inputs,seconds:Math.max(0,t-.05)}),vaporActive=state.waterVaporReleasedG>previous.waterVaporReleasedG,heatActive=!after&&local!==null&&local>=3&&local<20;
 const waterFraction=state.referenceWaterG?state.waterRemainingG/state.referenceWaterG:0,sampleFraction=(state.saltRemainingG+state.waterRemainingG)/inputs.sampleG*state.loadingProgress;
 const vapor=vaporActive?Array.from({length:14},(_,i)=>{const progress=((t*1.1+i/14)%1+1)%1;return{progress,opacity:(1-progress)*.6,position:[position[0]+Math.sin(i*2.4+progress*2)*.28,position[1]+.6+progress*1.4,Math.cos(i*1.3)*.15]as HydratePoint,svg:{x:svgPosition.x+Math.sin(i*2.4+progress*2)*18,y:svgPosition.y-28-progress*70}}}):[];
 const spillActive=state.saltSpilledG>previous.saltSpilledG,moistureActive=state.waterReabsorbedG>previous.waterReabsorbedG;
 const spill=spillActive?Array.from({length:9},(_,i)=>{const progress=((t*1.2+i/9)%1+1)%1,base=layout.positions.heating[1];return{progress,position:[position[0]+.58+progress,position[1]+.6-(position[1]+.6-base-.06)*progress*progress,.22]as HydratePoint,svg:{x:svgPosition.x+34+65*progress,y:svgPosition.y-20+(layout.svgStations.heating.y+240-svgPosition.y+20)*progress*progress}}}):[];
 const moisture=moistureActive?Array.from({length:4},(_,i)=>{const progress=((t*.65+i/4)%1+1)%1;return{progress,position:[position[0]+1.2*(1-progress),position[1]+1.6-progress,0]as HydratePoint,svg:{x:svgPosition.x+80*(1-progress),y:svgPosition.y-70+50*progress}}}):[];
 const depositedCount=Math.floor(clamp(state.saltSpilledG/(state.referenceSaltG*.06))*12+1e-10),loading=t>=10&&t<15;
 const loadingMarkers=loading?Array.from({length:8},(_,i)=>{const progress=((t*1.5+i/8)%1+1)%1;return{progress,position:[position[0]-.66*(1-progress),position[1]+1.29-.79*progress,0]as HydratePoint,svg:{x:svgPosition.x-44*(1-progress),y:svgPosition.y-86+66*progress}}}):[];
 return{state,layout,position,svgPosition,moving,from,to,transferProgress:clamp(u),heatActive,flameScale:heatActive?1+.08*Math.sin(t*8):0,vapor,spill,moisture,depositedCount,loading,loadingMarkers,waterFraction:clamp(waterFraction),sampleFraction:clamp(sampleFraction),lidAjar:heatActive||loading,locationText:moving?`Transfer with tongs: ${from} → ${to}`:after?'Compare the cooled observations':t<20?'Initial balance observations':`${from[0].toUpperCase()+from.slice(1)} station`};
}
