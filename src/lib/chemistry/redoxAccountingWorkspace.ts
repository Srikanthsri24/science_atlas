import{blankRedoxRecord,validateRedoxRecord,type RedoxRecord}from'./redoxAccountingRecord';
export interface RedoxSavedNotebook{id:string;label:string;record:RedoxRecord}
export interface RedoxWorkspace{version:1;current:RedoxRecord;saved:RedoxSavedNotebook[]}
export const blankRedoxWorkspace=(record:RedoxRecord=blankRedoxRecord()):RedoxWorkspace=>({version:1,current:validateRedoxRecord(record),saved:[]});
const identifier=(v:unknown)=>{if(typeof v!=='string'||!v.length||v.length>100)throw new RangeError('Invalid notebook identifier');return v};
const title=(v:unknown)=>{if(typeof v!=='string'||!v.length||v.length>160)throw new RangeError('Invalid notebook label');return v};
export function validateRedoxWorkspace(raw:unknown):RedoxWorkspace{const w=raw as RedoxWorkspace;if(!w||w.version!==1||!Array.isArray(w.saved)||w.saved.length>1000)throw new RangeError('Invalid redox workspace');const saved=w.saved.map(s=>({id:identifier(s.id),label:title(s.label),record:validateRedoxRecord(s.record)}));if(new Set(saved.map(s=>s.id)).size!==saved.length)throw new RangeError('Duplicate notebook identifier');return{version:1,current:validateRedoxRecord(w.current),saved}}
const hasWork=(r:RedoxRecord)=>Boolean(r.trials.length||r.plan||r.conclusion);
function saveCurrent(w:RedoxWorkspace,id:string,label:string){identifier(id);title(label);if(w.saved.some(s=>s.id===id))throw new RangeError('Notebook identifier already exists');return hasWork(w.current)?[...w.saved,{id,label,record:w.current}]:w.saved}
export function startRedoxNotebook(raw:RedoxWorkspace,id:string,label:string):RedoxWorkspace{const w=validateRedoxWorkspace(raw);return validateRedoxWorkspace({version:1,current:blankRedoxRecord(),saved:saveCurrent(w,id,label)})}
export function openRedoxNotebook(raw:RedoxWorkspace,selectedId:string,currentId:string,currentLabel:string):RedoxWorkspace{const w=validateRedoxWorkspace(raw),selected=w.saved.find(s=>s.id===selectedId);if(!selected)throw new RangeError('Saved notebook not found');const remaining={...w,saved:w.saved.filter(s=>s.id!==selectedId)};return validateRedoxWorkspace({version:1,current:selected.record,saved:saveCurrent(remaining,currentId,currentLabel)})}
