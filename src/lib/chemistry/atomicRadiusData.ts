/** Company-curated factual reference subset. Internal primary-source provenance: CL-0157 research notes. */
export type RadiusDefinition='covalent'|'effective_ionic';
export interface RadiusDatum{id:string;symbol:string;atomicZ:number;charge:number|null;coordination:number|null;radiusPm:number;definition:RadiusDefinition;referenceSet:string}
const covalent=([['Li',3,130],['Na',11,160],['K',19,200],['Mg',12,140],['Ca',20,174],['Al',13,124],['O',8,64],['F',9,60],['Cl',17,100]]as const).map(([symbol,atomicZ,radiusPm])=>({id:symbol+'-cov',symbol,atomicZ,charge:null,coordination:null,radiusPm,definition:'covalent'as const,referenceSet:'SA-RAD-COV-2026A'}));
const ionic=([['Li',3,1,6,76],['Na',11,1,6,102],['K',19,1,6,138],['Mg',12,2,6,72],['Ca',20,2,6,100],['Al',13,3,6,53.5],['O',8,-2,6,140],['F',9,-1,6,133],['Cl',17,-1,6,181],['Na',11,1,4,99],['Na',11,1,8,118],['Ca',20,2,8,112]]as const).map(([symbol,atomicZ,charge,coordination,radiusPm])=>({id:`${symbol}-ion-${coordination}`,symbol,atomicZ,charge,coordination,radiusPm,definition:'effective_ionic'as const,referenceSet:'SA-RAD-ION-1976A'}));
const rows=Object.freeze([...covalent,...ionic].map(r=>Object.freeze(r))),index=new Map<string,Readonly<RadiusDatum>>(rows.map(r=>[r.id,r]));
export function atomicRadiusDataset():RadiusDatum[]{return rows.map(r=>({...r}))}
export function atomicRadiusEntry(id:string):RadiusDatum{if(typeof id!=='string'||!index.has(id))throw new RangeError('Unknown radius reference entry');return{...index.get(id)!}}
export function atomicRadiusLabel(r:RadiusDatum){return r.definition==='covalent'?`${r.symbol} · covalent reference`:`${r.symbol}${Math.abs(r.charge!)===1?'':Math.abs(r.charge!)}${r.charge!>0?'+':'−'} · CN ${r.coordination}`}
