import{fractionalState,type FractionalInputs}from'./fractionalDistillation';
export type FractionalPoint=[number,number,number];
export const fractionalApparatus={columnRadius:1.3,trayTop:16.5,trayBottom:6,reboilerCentreY:2.8,reboilerRadius:1.5,receiverBaseY:-3,receiverHeight:2.8,receiverCapacityMol:20};
/** Linear interpolation by path length, not a fluid transit-time prediction. */
export function fractionalPathPoint(path:FractionalPoint[],phase:number):FractionalPoint{if(path.length<2||!Number.isFinite(phase)||phase<0||phase>1)throw Error('Invalid path phase');const lengths=path.slice(1).map((p,i)=>Math.hypot(...p.map((v,j)=>v-path[i][j]))),total=lengths.reduce((a,b)=>a+b,0);if(total===0)throw Error('Empty path length');let distance=phase*total;for(let i=0;i<lengths.length;i++){if(distance<=lengths[i]||i===lengths.length-1){const f=lengths[i]===0?0:distance/lengths[i];return path[i].map((v,j)=>v+(path[i+1][j]-v)*f)as FractionalPoint}distance-=lengths[i]}return path.at(-1)!;}
export function fractionalGeometry(raw:FractionalInputs){const s=fractionalState(raw),q=s.inputs,A=fractionalApparatus,trays=s.stages.slice(0,q.trays).map((a,i)=>({...a,y:A.trayTop-i*(A.trayTop-A.trayBottom)/(q.trays-1),side:i%2===0?1:-1})),feedY=trays[s.feedStage-1].y;
 type Flow={id:string;kind:'vapour'|'liquid';rate:number;aFraction:number;path:FractionalPoint[]};const flows:Flow[]=[
 {id:'Saturated liquid feed',kind:'liquid',rate:s.F,aFraction:q.feedA,path:[[-7,12.3,0],[-2.2,12.3,0],[-2.2,feedY+.25,0],[-.8,feedY+.25,0]]},
 {id:'Rising vapour',kind:'vapour',rate:s.V,aFraction:s.stages.at(-1)!.vapourA,path:[[0,4.15,0],[0,17.7,0],[4,17.7,0]]},
 {id:'Total condenser',kind:'liquid',rate:s.V,aFraction:s.xD,path:[[4,17.7,0],[8,17.7,0],[9,17.7,0]]},
 {id:'Reflux return',kind:'liquid',rate:s.L,aFraction:s.xD,path:[[9,17.7,0],[9,17.4,1],[2,17.4,1],[2,17,1],[0,17,1]]},
 {id:'Distillate product',kind:'liquid',rate:s.D,aFraction:s.xD,path:[[9,17.7,0],[10,17.7,0],[10,.2,0],[9,.2,0]]},
 {id:'Bottoms product',kind:'liquid',rate:s.B,aFraction:s.xB,path:[[.8,1.7,0],[3,1.7,0],[3,.2,0],[5,.2,0]]},
 ...trays.slice(0,-1).map((a,i)=>({id:`Downcomer ${i+1}`,kind:'liquid'as const,rate:a.outLiquid,aFraction:a.liquidA,path:[[a.side*.95,a.y+.15,.45],[a.side*.95,trays[i+1].y+.15,.45]]as FractionalPoint[]})),
 {id:'Liquid to reboiler',kind:'liquid',rate:s.Ls,aFraction:trays.at(-1)!.liquidA,path:[[trays.at(-1)!.side*.95,6.15,.45],[1.8,6.15,.45],[1.8,3.4,.45],[1.2,3.4,.45]]}
 ];
 const paths=flows.map(flow=>({...flow,markers:Array.from({length:flow.id.startsWith('Downcomer')?2:6},(_,i)=>{const phase=(q.seconds*(.07+.03*flow.rate)+i/(flow.id.startsWith('Downcomer')?2:6))%1,point=fractionalPathPoint(flow.path,phase);let aFraction=flow.aFraction;if(flow.id==='Rising vapour'){const idx=Math.max(0,Math.min(q.trays-1,Math.round((16.5-point[1])/(10.5/(q.trays-1)))));aFraction=point[1]>=17?s.xD:point[1]<6?s.stages.at(-1)!.vapourA:trays[idx].vapourA;}return{point,aFraction}})}));
 const receivers=[{id:'Distillate',x:9,moles:s.distillateMoles,aFraction:s.collectedDistillateA},{id:'Bottoms',x:5,moles:s.bottomsMoles,aFraction:s.collectedBottomsA}].map(r=>({...r,height:(A.receiverHeight-.2)*r.moles/A.receiverCapacityMol,surfaceY:A.receiverBaseY+.1+(A.receiverHeight-.2)*r.moles/A.receiverCapacityMol}));return{s,trays,feedY,paths,receivers};}
