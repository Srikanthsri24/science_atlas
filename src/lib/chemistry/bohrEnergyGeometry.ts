import{bohrEnergyState,type BohrInputs}from'./bohrEnergyLevels';
export type BohrPoint=[number,number,number];
export type BohrEnergyScale='absolute'|'relative';
/** Energy coordinates are an abstract diagram, never a spatial electron trajectory. */
export function bohrEnergyGeometry(inputs:BohrInputs,scale:BohrEnergyScale='relative'){
 if(scale!=='relative'&&scale!=='absolute')throw new RangeError('Unknown energy scale');
 const s=bohrEnergyState(inputs),domainMin=scale==='relative'?-1.03:-125,domainMax=0,energyCoordinate=(energyJ:number)=>scale==='relative'?energyJ/(s.bindingJ*s.inputs.nuclearZ**2):energyJ/s.constants.elementaryChargeC;
 const y=(energyJ:number)=>-2.4+4.8*(energyCoordinate(energyJ)-domainMin)/(domainMax-domainMin);
 const levels=s.levels.map(l=>({...l,position:[0,y(l.energyJ),0]as BohrPoint,axisValue:energyCoordinate(l.energyJ),occupied:l.n===s.occupiedN,initial:l.n===s.inputs.initialN,final:l.n===s.inputs.finalN}));
 const packetCentre:BohrPoint|null=s.photonProgress===null?null:[s.kind==='emission'?5*s.photonProgress:-5+5*s.photonProgress,-.4,0];
 // A constant-width illustrative packet, not a sampled physical wavelength or probability density.
 const packetWave:BohrPoint[]=packetCentre===null?[]:Array.from({length:65},(_,i)=>{const u=-1+2*i/64;return[packetCentre[0]+u*.42,packetCentre[1]+.19*Math.exp(-4*u*u)*Math.sin(2*Math.PI*(3*u-inputs.seconds/3)),0]as BohrPoint}).filter(p=>p[0]>=(s.kind==='emission'?0:-5)&&p[0]<=(s.kind==='emission'?5:0));
 return{state:s,scale,domainMin,domainMax,axisLabel:scale==='relative'?'Relative energy E/(BZ²) · dimensionless':'Absolute energy / eV · fixed −125 to 0',levels,initialY:y(s.initial.energyJ),finalY:y(s.final.energyJ),occupiedY:y(s.atomEnergyJ),ionizationY:y(0),packetCentre,packetWave,packetDirection:packetCentre===null?null:[1,0,0]as BohrPoint,atomPosition:[0,-.4,0]as BohrPoint,sourcePosition:[-5,-.4,0]as BohrPoint,detectorPosition:[5,-.4,0]as BohrPoint};
}
