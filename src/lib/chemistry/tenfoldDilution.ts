/** CL-0176: serial 10 mL aliquots made UP TO 100 mL, at ideal 25 °C.
 * Each flask is independently mixed before the next aliquot is taken.
 * Concentration activities, volume contraction, CO2 and electrode error omitted.
 * Teaching time describes operations, not measured mixing kinetics.
 */
export interface TenfoldInputs {kind:'acid'|'base';formalMolL:number;steps:number;seconds:number}
export const tenfoldReference={kw:1e-14,aliquotMl:10,finalMl:100,durationS:240}as const;
export const defaultTenfold:TenfoldInputs={kind:'acid',formalMolL:.01,steps:3,seconds:0};
export function validateTenfold(raw:TenfoldInputs):TenfoldInputs{
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||!['acid','base'].includes(raw.kind))throw new RangeError('Invalid strong reference');
 for(const [key,lo,hi]of [['formalMolL',1e-9,.1],['steps',1,3],['seconds',0,240]]as const){const v=raw[key];if(typeof v!=='number'||!Number.isFinite(v)||v<lo||v>hi)throw new RangeError(`Invalid ${key}`);}
 if(!Number.isInteger(raw.steps))throw new RangeError('Whole dilution steps required');
 return{kind:raw.kind,formalMolL:raw.formalMolL,steps:raw.steps,seconds:raw.seconds};
}
function equilibrium(formalMolL:number,kind:'acid'|'base'){
 const d=kind==='acid'?formalMolL:-formalMolL,root=Math.hypot(d,2e-7);
 const hydrogenMolL=d>=0?(d+root)/2:2e-14/(root-d),hydroxideMolL=1e-14/hydrogenMolL;
 return{hydrogenMolL,hydroxideMolL,pH:-Math.log10(hydrogenMolL),pOH:-Math.log10(hydroxideMolL),chargeResidualMolL:hydrogenMolL-hydroxideMolL-d};
}
export function tenfoldDilution(raw:TenfoldInputs){
 const inputs=validateTenfold(raw),initial=equilibrium(inputs.formalMolL,inputs.kind);
 const rows=Array.from({length:inputs.steps+1},(_,step)=>{
  const factor=10**step,formalMolL=inputs.formalMolL/factor,state=equilibrium(formalMolL,inputs.kind);
  const donorFormalMolL=step?inputs.formalMolL/10**(step-1):inputs.formalMolL;
  const transferredMol=donorFormalMolL*.01,finalSoluteMol=formalMolL*.1;
  return{step,factor,formalMolL,...state,donorFormalMolL,transferredMol:step?transferredMol:null,finalSoluteMol,soluteResidualMol:step?finalSoluteMol-transferredMol:0,deltaPH:state.pH-initial.pH,approximatePH:initial.pH+(inputs.kind==='acid'?step:-step)};
 });
 // Each operation has 20 s transfer, 30 s make-to-mark, 15 s mix, 15 s compare.
 const operation=Math.min(inputs.steps-1,Math.floor(inputs.seconds/80)),localSeconds=inputs.seconds-operation*80;
 const transferFraction=Math.min(1,localSeconds/20),waterFraction=Math.max(0,Math.min(1,(localSeconds-20)/30));
 const receivingMl=10*transferFraction+90*waterFraction;
 const stage=localSeconds<20?'transfer':localSeconds<50?'make-to-mark':localSeconds<65?'mix':'compare';
 return{inputs,initial,rows,operation:operation+1,localSeconds,transferFraction,waterFraction,receivingMl,stage,complete:inputs.seconds>=inputs.steps*80,final:rows[rows.length-1]};
}
