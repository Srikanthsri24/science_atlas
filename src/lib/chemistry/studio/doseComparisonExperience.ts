import{validateSoapDetergentRecord}from'../soapDetergentRecord';
import { defaultSoapDetergent, validateSoapDetergent, soapDetergentState, type SoapDetergentInputs } from '../soapDetergent';
import { soapDetergentGeometry } from '../soapDetergentGeometry';
/** CL-0110 presentation staging. Seconds are not measured reaction kinetics. */
export const doseComparisonChapters = [
 {time:0,title:'Prepare four matched samples'},
 {time:16,title:'Deliver finite stocks'},
 {time:92,title:'Withdraw the metering heads'},
 {time:102,title:'Close before agitation'},
 {time:114,title:'Apply matched agitation'},
 {time:154,title:'Compare equal moles and equal mass'},
 {time:182,title:'Separate availability from hardness'},
 {time:214,title:'Close the material and charge accounts'},
] as const;
const progress=(t:number,a:number,b:number)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
function time(t:number,max:number){if(!Number.isFinite(t)||t<0||t>max)throw new RangeError(`Presentation time must be 0–${max} seconds`)}
/** Reuse the audited cap path without changing the frozen geometry model. */
export function doseComparisonProtocol(t:number){
 time(t,120);
 if(t<=12)return t*15/12;
 if(t<=72)return 15+(t-12)*50/60;
 if(t<=77)return 65+(t-72)*2.5/5;
 if(t<=82)return 67.5+(t-77)*2.5/5;
 if(t<=110)return 70+(t-82)*40/28;
 return 110+(t-110);
}
export function doseComparisonManual(t:number,raw:SoapDetergentInputs){
 time(t,120);const start=validateSoapDetergent(raw);
 const q={...start,deliveredMl:start.deliveredMl+(20-start.deliveredMl)*progress(t,12,72),agitationCycles:start.agitationCycles+(30-start.agitationCycles)*progress(t,82,110)};
 return {q,seconds:t,protocolSeconds:doseComparisonProtocol(t),delivering:t>12&&t<72&&start.deliveredMl<20,agitating:t>82&&t<110&&start.agitationCycles<30,
 caption:t<12?'Read the starting dose and stock matching basis. Four separate finite stocks remain accounted for.':t<72?(start.deliveredMl>=20?'The selected dose is already 20 mL. No additional stock is delivered; next withdraw the heads and close the samples.':'Deliver equal stock volumes. Equal molarity matches moles; equal mass per litre matches solute mass.'):t<77?'Withdraw the metering heads before moving the stoppers.':t<82?'Lift, translate and lower each stopper clear of the glass.':t<110?(start.agitationCycles>=30?'The selected preparation already has 30 agitation cycles. No additional agitation is prescribed.':'Apply matched agitation to the closed samples. Agitation does not change the ideal stoichiometric result.'):'Compare unprecipitated inventory, remaining hardness and retained stock. The animation does not predict foam or cleansing.'};
}
export function doseComparisonGuide(t:number,matching:SoapDetergentInputs['matching']='molar'){
 time(t,240);const q=validateSoapDetergent({...defaultSoapDetergent,matching,deliveredMl:20*progress(t,16,92),agitationCycles:30*progress(t,114,154)});
 let index=0;doseComparisonChapters.forEach((v,i)=>{if(t>=v.time)index=i});
 const protocolSeconds=t<=16?15*t/16:t<=92?15+50*(t-16)/76:t<=102?65+2.5*(t-92)/10:t<=114?67.5+2.5*(t-102)/12:t<=154?70+40*(t-114)/40:110+10*progress(t,154,240);
 const state=soapDetergentState(q),soap=state.cells[1],det=state.cells[3],f=(v:number)=>Number(v.toPrecision(5)).toString(),summaries=[
 'Prepare four fresh 50 mL samples. Compare each surfactant in soft water and in the same calcium/magnesium preparation. Each station has its own finite 20 mL stock.',
 'Meter the same stock volume into every sample. Stock falls as nominal vessel volume rises. Matching by molarity matches moles; matching solute mass per litre matches delivered grams.',
 'Delivery is complete. Withdraw the metering heads before moving the stoppers. No additional stock enters during closure.',
 'Raise each stopper outside the flask, move it over the neck, then lower it. Close the samples before matched agitation.',
 'Apply the same 30 agitation cycles to the closed samples. The ideal stoichiometric result does not depend on shaking; foam and washing performance are not predicted.',
 q.matching==='molar'?'Both stocks deliver '+f(soap.deliveredSurfactantMol*1000)+' mmol, but soap delivers '+f(soap.deliveredSurfactantG)+' g and the neutral reference '+f(det.deliveredSurfactantG)+' g. Equal numbers of molecules do not imply equal masses.':'Soap delivers '+f(soap.deliveredSurfactantMol*1000)+' mmol and the neutral reference '+f(det.deliveredSurfactantMol*1000)+' mmol. Both deliver '+f(soap.deliveredSurfactantG)+' g. Equal masses do not imply equal numbers of molecules.',
 'Each divalent ion binds two oleate anions in this reference. Hard-water soap retains '+f(soap.freeSurfactantMol*1000)+' mmol unprecipitated. The neutral reference retains '+f(det.freeSurfactantMol*1000)+' mmol while '+f(det.residualHardnessMgL)+' mg/L hardness as CaCO₃ remains. The particle sketch explains a ratio, not reaction speed.',
 'Close the complete account: each station retains '+f(soap.finalAccountG)+' g across its vessel and remaining stock. Include carrier material and counterions. Unprecipitated surfactant, hardness removal and washing performance are different claims.'
 ];
 return{q,seconds:t,protocolSeconds,index,title:doseComparisonChapters[index].title,summary:summaries[index],delivering:t>16&&t<92,agitating:t>114&&t<154};
}
export function doseComparisonExperience(q:SoapDetergentInputs,protocolSeconds?:number){return{state:soapDetergentState(q),geometry:soapDetergentGeometry(q,protocolSeconds)}}

/** Completed preparations replay as explicitly fresh controls; partial preparations continue. */
export function doseComparisonStart(raw:SoapDetergentInputs,elapsed:number){time(elapsed,120);const q=validateSoapDetergent(raw);return elapsed>=120||(q.deliveredMl>=20&&q.agitationCycles>=30)?{...q,deliveredMl:0,agitationCycles:0}:q}

/** A malformed/empty new slot must not shadow a meaningful retained legacy practical. */
export function doseComparisonInitialRecord(current:unknown,legacy:unknown){
 const read=(value:unknown)=>{try{return validateSoapDetergentRecord(typeof value==='string'?JSON.parse(value):value)}catch{return{plan:'',conclusion:'',trials:[]}}},a=read(current),b=read(legacy),meaningful=(r:ReturnType<typeof read>)=>r.trials.length>0||r.plan.length>0||r.conclusion.length>0;
 return meaningful(a)?a:meaningful(b)?b:a;
}
