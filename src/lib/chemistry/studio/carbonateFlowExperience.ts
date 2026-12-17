import{defaultCarbonateExposure,validateCarbonateExposure,carbonateExposureState,type CarbonateExposureInputs}from'../carbonateExposure';
import{carbonateExposureGeometry}from'../carbonateExposureGeometry';
import{validateCarbonateExposureRecord}from'../carbonateExposureRecord';
const fraction=(t:number,a:number,b:number)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
function time(t:number,max:number){if(!Number.isFinite(t)||t<0||t>max)throw new RangeError(`Use0–${max} presentation seconds`)}
// Original preparation domain: values below1nL are a staging boundary, not physical drops.
const exposure=(v:number)=>v>0&&v<1e-6?0:v;
const f=(v:number)=>Number(v.toPrecision(5)).toString();
export const carbonateFlowChapters=[{time:0,title:'Prepare four finite controls'},{time:14,title:'Meter the exposure'},{time:104,title:'Inspect the small surface loss'},{time:130,title:'Separate contact from bypass'},{time:158,title:'Partition released carbon dioxide'},{time:186,title:'Read the dry-gas equivalent'},{time:214,title:'Close the whole material account'},{time:232,title:'State what this model establishes'}]as const;
export function carbonateFlowManual(t:number,raw:CarbonateExposureInputs){
 time(t,120);const start=validateCarbonateExposure(raw),deliveredMl=exposure(start.deliveredMl+(1000-start.deliveredMl)*fraction(t,12,108)),q={...start,deliveredMl},protocolSeconds=t<=12?t*15/12:t<=108?15+(t-12)*90/96:105+(t-108)*15/12;
 return{q,seconds:t,protocolSeconds,flowActive:t>12&&t<108&&start.deliveredMl<1000&&deliveredMl>0,caption:t<12?'Read the initial preparation. Each control retains its own finite 1000 mL stock.':t<108?(start.deliveredMl>=1000?'The selected exposure is already 1000 mL. No additional stock is delivered. Replay to prepare fresh controls.':'Continue the selected exposure toward 1000 mL. The contact stream can react; the bypass stream still enters runoff. This is staged delivery, not a weathering rate.'):'Compare the remaining solid, runoff ions, captured gas and escaped gas. Retain unused stock in the complete account.'};
}
export function carbonateFlowStart(raw:CarbonateExposureInputs,elapsed:number){time(elapsed,120);const q=validateCarbonateExposure(raw);return elapsed>=120||q.deliveredMl>=1000?{...q,deliveredMl:0}:q}
export function carbonateFlowGuide(t:number,raw:CarbonateExposureInputs=defaultCarbonateExposure){
 time(t,240);const start=validateCarbonateExposure(raw),q={...start,deliveredMl:exposure(1000*fraction(t,14,104))},state=carbonateExposureState(q),s=state.cells[2];let index=0;carbonateFlowChapters.forEach((v,i)=>{if(t>=v.time)index=i});
 const protocolSeconds=t<=14?t*15/14:t<=104?15+(t-14):105+15*fraction(t,104,240),summaries=[
 'Start fresh at zero exposure using the selected preparation. Compare water, half-strength acid, selected acid and a reagent blank without carbonate. Each has a separate 1000 mL stock.',
 'Meter matched cumulative volumes. Stock falls as nominal runoff rises. Delivered acid and the contact fraction set accessible acid; no rainfall intensity or reaction-time law is inferred.',
 'The selected-acid specimen loses '+f(s.specimenLostG*1000)+' mg. Its uniform loss depth is '+f(s.removedDepthMm*1000)+' µm. The physical slab stays true to mass/density/area; the separate section magnifies depth only.',
 'Of the selected exposure, '+f(s.contactStreamMl)+' mL contacts the specimen and '+f(s.bypassStreamMl)+' mL bypasses it. One carbonate unit consumes two acid equivalents in this reference; inaccessible acid does not remove more carbonate.',
 'The selected reaction releases '+f(s.carbonDioxideMol*1e6)+' µmol of CO₂. Capture retains '+f(s.capturedGasMol*1e6)+' µmol; '+f(s.escapedGasMol*1e6)+' µmol escapes. Capture changes the account, not carbonate consumption.',
 'The selected captured dry-gas equivalent is '+f(s.capturedGasMl)+' mL at '+f(q.temperatureK)+' K and '+f(q.pressureKPa)+' kPa. Apply V=nRT/P with consistent units. This is not wet collected gas or a bubble-rate prediction.',
 'Remaining solid, runoff, captured gas and unused stock retain '+f(s.retainedAccountG)+' g. Add escaped gas '+f(s.escapedGasG)+' g to recover the initial '+f(s.initialAccountG)+' g. Stone loss and whole-apparatus loss are different quantities.',
 'Use the trial values to support the result. This defined acid-capacity reference does not establish natural-rain pH, real monument loss, surface roughness or an environmental weathering rate.'
 ];
 return{q,seconds:t,protocolSeconds,index,title:carbonateFlowChapters[index].title,summary:summaries[index],flowActive:t>14&&t<104&&q.deliveredMl>0};
}
export function carbonateFlowExperience(q:CarbonateExposureInputs,protocolSeconds?:number){return{state:carbonateExposureState(q),geometry:carbonateExposureGeometry(q,protocolSeconds)}}
export function carbonateFlowMotion(raw:CarbonateExposureInputs,active:boolean){const q=validateCarbonateExposure(raw),feed=active&&q.deliveredMl>0&&q.deliveredMl<1000;return carbonateExposureState(q).cells.map(s=>{const reacting=feed&&s.hasSpecimen&&s.acidMmolL>0&&q.contactFraction>0&&!s.specimenExhausted;return{id:s.id,feed,contact:feed&&q.contactFraction>0,bypass:feed&&q.contactFraction<1,runoff:feed,reacting,capture:reacting&&q.captureFraction>0,escape:reacting&&q.captureFraction<1}})}
export function carbonateFlowTrace(raw:CarbonateExposureInputs,steps=40){const q=validateCarbonateExposure(raw);if(!Number.isInteger(steps)||steps<2||steps>200)throw new RangeError('Use2–200 exposure intervals');const points=Array.from({length:steps+1},(_,i)=>exposure(q.deliveredMl*i/steps));for(const s of carbonateExposureState(q).cells)if(s.requiredDoseMl!==null&&s.requiredDoseMl>0&&s.requiredDoseMl<q.deliveredMl)points.push(exposure(s.requiredDoseMl));return[...new Set(points)].sort((a,b)=>a-b).map(deliveredMl=>({deliveredMl,cells:carbonateExposureState({...q,deliveredMl}).cells}))}
export function carbonateFlowInitialRecord(current:unknown,legacy:unknown){const read=(v:unknown)=>{try{return validateCarbonateExposureRecord(typeof v==='string'?JSON.parse(v):v)}catch{return{plan:'',conclusion:'',trials:[]}}},a=read(current),b=read(legacy),has=(r:ReturnType<typeof read>)=>r.trials.length>0||r.plan.length>0||r.conclusion.length>0;return has(a)?a:has(b)?b:a}
