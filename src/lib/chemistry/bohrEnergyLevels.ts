/** Original one-electron reference model; teaching events are not quantum lifetimes. */
export interface BohrInputs { nuclearZ:number; initialN:number; finalN:number; seconds:number }
export const bohrConstants=Object.freeze({planckJs:6.62607015e-34,lightMS:299792458,elementaryChargeC:1.602176634e-19,rydbergM:10973731.568157,bohrRadiusM:5.29177210544e-11});
export const defaultBohrInputs:Readonly<BohrInputs>=Object.freeze({nuclearZ:1,initialN:3,finalN:2,seconds:0});
export function validateBohrInputs(raw:BohrInputs):BohrInputs {
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new RangeError('One-electron conditions required');
 for(const[key,lo,hi,integer]of [['nuclearZ',1,3,true],['initialN',1,6,true],['finalN',1,6,true],['seconds',0,180,false]]as const){const v=raw[key];if(typeof v!=='number'||!Number.isFinite(v)||v<lo||v>hi||(integer&&!Number.isInteger(v)))throw new RangeError('Invalid '+key)}
 return{nuclearZ:raw.nuclearZ,initialN:raw.initialN,finalN:raw.finalN,seconds:raw.seconds};
}
export function bohrEnergyState(raw:BohrInputs=defaultBohrInputs){
 const q=validateBohrInputs(raw),c=bohrConstants,bindingJ=c.planckJs*c.lightMS*c.rydbergM,z2=q.nuclearZ**2;
 const level=(n:number)=>({n,energyJ:-bindingJ*z2/n**2,energyEV:-bindingJ*z2/n**2/c.elementaryChargeC,historicalRadiusM:c.bohrRadiusM*n**2/q.nuclearZ});
 const initial=level(q.initialN),final=level(q.finalN),deltaAtomJ=final.energyJ-initial.energyJ;
 const kind=q.initialN===q.finalN?'none':deltaAtomJ<0?'emission':'absorption',hasTransition=kind!=='none',photonJ=hasTransition?Math.abs(deltaAtomJ):null;
 const frequencyHz=photonJ===null?null:photonJ/c.planckJs,wavelengthM=frequencyHz===null?null:c.lightMS/frequencyHz;
 const changed=hasTransition&&q.seconds>=90,detected=kind==='emission'&&q.seconds>=150,absorbed=kind==='absorption'&&q.seconds>=90;
 const inFlight=kind==='emission'?q.seconds>=90&&q.seconds<150:kind==='absorption'?q.seconds>=30&&q.seconds<90:false;
 const sourceCount=kind==='absorption'&&q.seconds<30?1:0,flightCount=inFlight?1:0,detectedCount=detected?1:0,absorbedCount=absorbed?1:0,createdCount=kind==='emission'&&q.seconds>=90?1:kind==='absorption'?1:0;
 const photonProgress=inFlight?(q.seconds-(kind==='emission'?90:30))/60:null;
 const atomEnergyJ=changed?final.energyJ:initial.energyJ,radiationAccountJ=photonJ===null?0:photonJ*(sourceCount+flightCount+detectedCount),initialTotalJ=initial.energyJ+(kind==='absorption'?(photonJ??0):0);
 const nm=wavelengthM===null?null:wavelengthM*1e9,region=nm===null?'No transition':nm<380?'Ultraviolet':nm<=780?'Visible (approximate band)':'Infrared';
 const lower=Math.min(q.initialN,q.finalN),series=hasTransition?['','Lyman','Balmer','Paschen','Brackett','Pfund','Humphreys'][lower]:'No line';
 return{inputs:q,constants:{...c},species:['','H','He⁺','Li²⁺'][q.nuclearZ],bindingJ,initial,final,levels:Array.from({length:6},(_,i)=>level(i+1)),deltaAtomJ,kind,hasTransition,photonJ,frequencyHz,wavelengthM,wavenumberM:wavelengthM===null?null:1/wavelengthM,region,series,
  changed,occupiedN:changed?q.finalN:q.initialN,atomEnergyJ,sourceCount,flightCount,detectedCount,absorbedCount,createdCount,inFlight,photonProgress,detected,absorbed,radiationAccountJ,initialTotalJ,totalAccountJ:atomEnergyJ+radiationAccountJ,energyResidualJ:atomEnergyJ+radiationAccountJ-initialTotalJ,
  releasedFinalN:changed?q.finalN:null,releasedPhotonEnergyJ:detected||absorbed?photonJ:null,releasedWavelengthM:detected||absorbed?wavelengthM:null,
  phase:q.seconds<30?'Inspect the one-electron source':q.seconds<60?'Predict the signed energy-level difference':q.seconds<90?(kind==='absorption'?'Follow the resonant incident photon':'Compare initial and final energies'):q.seconds<150?(kind==='emission'?'Follow the emitted photon':kind==='absorption'?'Record photon absorption and the upper state':'No energy difference: no transition'):q.seconds<165?'Record the event and close the energy account':'Substitute values and compare transitions',
  scope:'One-electron, nonrelativistic, infinite-nuclear-mass Coulomb/Bohr energy reference for H, He⁺ and Li²⁺. Fixed central constants; uncertainties are not propagated. Reduced mass, recoil, fine structure, Lamb shifts, external fields, intensities, lifetimes and sublevel selection rules are omitted. Principal quantum numbers determine energy differences here, not transition probabilities. A state change is an instructional event at 90 teaching seconds, not a computed lifetime or a classical electron flight. Photon travel is schematic and slowed independently of atomic scales; its drawn wave is not a resolved electromagnetic field or calibrated wavelength. Historical Bohr radii do not describe measured electron paths or quantum probability clouds. Wavelengths are ideal vacuum values, not measured air-spectrum lines. Visible-band boundaries are approximate. Editorial class placement awaits official mapping.'};
}
