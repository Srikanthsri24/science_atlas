import {periodicConstructionState,periodicColumns,type PeriodicInputs} from './periodicConstruction';
export type PeriodicPoint=[number,number,number];
export function periodicFramePoints(portrait=false){return(portrait?[-5.3,5.3]:[-8.6,7.4]).flatMap(x=>(portrait?[-5,5.6]:[-4.1,4.1]).flatMap(y=>[-.4,1].map(z=>[x,y,z]as PeriodicPoint)))}
export function periodicConstructionGeometry(inputs:PeriodicInputs,portrait=false){const state=periodicConstructionState(inputs),base=portrait?2.5:.4,boardX=portrait?0:2;
 const target=(period:number,group:number):PeriodicPoint=>[boardX+(periodicColumns.indexOf(group)-3.5)*1.12,base+(2.5-period)*1.12,0];
 const tray=(i:number):PeriodicPoint=>portrait?[((i%8)-3.5)*1.12,-2.4-Math.floor(i/8)*.82,.05]:[-7.4+(i%3)*.9,3.1-Math.floor(i/3)*.86,.05];
 const cards=state.cards.map((card,i)=>{const source=tray(i),destination=target(card.period,card.group),u=card.flight??0,h=u*u*(3-2*u);const position:PeriodicPoint=card.status==='placed'?destination:card.status==='tray'?source:[source[0]+(destination[0]-source[0])*h,source[1]+(destination[1]-source[1])*h,source[2]+(destination[2]-source[2])*h+.65*Math.sin(Math.PI*u)];return{...card,source,destination,position}});
 const slots=[1,2,3,4].flatMap(period=>periodicColumns.map(group=>({period,group,position:target(period,group),included:state.elements.some(e=>e.period===period&&e.group===group)})));
 return{state,cards,slots,boardCentre:[boardX,base, -.16]as PeriodicPoint,boardSize:[9.6,5.25,.22]as PeriodicPoint,trayCentre:(portrait?[0,-3.2,-.13]:[-6.5,.3,-.13])as PeriodicPoint,traySize:(portrait?[9.6,2.8,.2]:[3.4,6.6,.2])as PeriodicPoint,points:periodicFramePoints(portrait)};
}
