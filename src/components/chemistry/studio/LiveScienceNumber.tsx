import{useId,useState}from'react';

/** Live model updates are rendered directly; only a student's active edit owns a draft. */
export default function LiveScienceNumber({label,value,min,max,onCommit}:{label:string;value:number;min:number;max:number;onCommit:(n:number)=>void}){
 const id=useId(),[draft,setDraft]=useState(''),[editing,setEditing]=useState(false),[error,setError]=useState('');
 const finish=()=>{if(!editing)return;const n=Number(draft);setEditing(false);if(!draft.trim()||!Number.isFinite(n)||n<min||n>max){setError(`Use ${min}–${max}. The previous value was retained.`);return}setError('');if(n!==value)onCommit(n)};
 return <><input type='text' inputMode='decimal' aria-label={label} aria-describedby={id} aria-invalid={!!error} value={editing?draft:String(value)} onFocus={()=>{setDraft(String(value));setEditing(true)}} onChange={e=>{setDraft(e.target.value);setEditing(true);setError('')}} onBlur={finish} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();finish()}else if(e.key==='Escape'){e.preventDefault();setEditing(false);setError('')}}}/><small id={id}>{error||'Apply with Enter or leave this field.'}</small></>;
}
