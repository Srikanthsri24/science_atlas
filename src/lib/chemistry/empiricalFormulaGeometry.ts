import{empiricalVisibleEvidence}from'./empiricalFormulaRecord';
import type{EmpiricalInputs,FormulaElement}from'./empiricalFormula';
export type AnalysisPoint=[number,number,number];
export type AnalysisFocus='whole'|'analysis'|'amounts'|'inference';
export const empiricalCountPlate={x:.25,y:.16,w:.63,h:.48}as const;
export const formulaElementColors:Record<FormulaElement,string>={C:'#8faebf',H:'#f3e7c1',O:'#ee9996'};
const ramp=(t:number,a:number,b:number)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
/** Dimensions and glyph positions are presentation coordinates, never molecular geometry or vessel volume. */
export function empiricalFormulaGeometry(inputs:EmpiricalInputs,portrait=false){
 const evidence=empiricalVisibleEvidence(inputs),s=evidence.state,t=s.inputs.seconds,maxAmount=Math.max(...s.entries.map(e=>e.reportedAmountMol));
 const bars=s.entries.map((e,i)=>({...e,x:(i-(s.entries.length-1)/2)*1.05,fullHeight:3*e.reportedAmountMol/maxAmount,displayHeight:3*e.reportedAmountMol/maxAmount*e.displayAssemblyFraction,color:formulaElementColors[e.element]}));
 const layout=empiricalAnalysisLayout(portrait,'whole'),flow:{element:FormulaElement;progress:number;position:AnalysisPoint;rotationZ:number}[]=[];
 if(s.analysisRevealed&&t<115){const index=Math.min(s.entries.length-1,Math.floor((t-35)*s.entries.length/80)),entry=s.entries[index],start=35+80*index/s.entries.length,end=35+80*(index+1)/s.entries.length;
  for(let i=0;i<12;i++){const first=start+i*.9/12;if(t<first)continue;const age=(t-first)%.9,born=t-age;if(born<end){const u=age/.9;flow.push({element:entry.element,progress:u,rotationZ:Math.atan2(-(layout.positions.amounts[0]-1.6-layout.positions.analysis[0]-2),layout.positions.amounts[1]-layout.positions.analysis[1]+Math.PI*.35*Math.cos(Math.PI*u)),position:[layout.positions.analysis[0]+2+(layout.positions.amounts[0]-1.6-layout.positions.analysis[0]-2)*u,layout.positions.analysis[1]+1.6+(layout.positions.amounts[1]-layout.positions.analysis[1])*u+Math.sin(Math.PI*u)*.35,0]});}}
 }
 const basis=evidence.basis,ratioBuild=ramp(t,115,150),multiplierBuild=ramp(t,150,200);
 const groups=basis?Array.from({length:s.inputs.proposedMultiplier},(_,index)=>{
  const tokenCount=Object.values(basis.counts).reduce((total,n)=>total+(n??0),0),progress=index===0?ratioBuild:Math.max(0,Math.min(1,multiplierBuild*(s.inputs.proposedMultiplier-1)-(index-1))),tokens:{element:FormulaElement;index:number;visible:boolean;position:AnalysisPoint}[]=[];let n=0;
  for(const[element,count]of Object.entries(basis.counts)as[FormulaElement,number][])for(let j=0;j<count;j++){const k=n++;tokens.push({element,index:k,visible:k<Math.floor(progress*tokenCount+1e-12),position:[(k%6)*.105,Math.floor(k/6)*.11,.04]});}
  return{index,progress,tokens,position3D:[-1.85+(index%6)*.64,.4-Math.floor(index/6)*.55,.3]as AnalysisPoint};
 }):[];
 const probe=s.independentMassRevealed?Math.min(12,1+Math.floor(ramp(t,150,195)*12)):null;
 const factors=basis?Array.from({length:12},(_,i)=>{const factor=i+1,compatible=s.molecularCandidates.some(c=>c.empiricalFormula===basis.formula&&c.factor===factor);return{factor,proposed:factor===s.inputs.proposedMultiplier,testing:factor===(t>=195?s.inputs.proposedMultiplier:probe),status:!s.inputs.independentMassAvailable?'not_supplied':!s.independentMassRevealed?'pending':compatible?'fits':'outside'};}):[];
 return{evidence,bars,flow,groups,factors,ratioBuild,multiplierBuild,molarScaleMolPerUnit:maxAmount/3,cardArrival:ramp(t,0,25)};
}
export function empiricalAnalysisLayout(portrait:boolean,focus:AnalysisFocus){
 const svgPanels=portrait?{analysis:{x:30,y:30,w:580,h:270},amounts:{x:30,y:340,w:580,h:380},inference:{x:30,y:760,w:580,h:470}}:{analysis:{x:20,y:70,w:285,h:360},amounts:{x:335,y:70,w:350,h:430},inference:{x:720,y:70,w:360,h:470}};
 const viewBox=focus==='whole'?(portrait?'0 0 640 1270':'0 0 1100 590'):(()=>{const p=svgPanels[focus];return`${p.x-15} ${p.y-15} ${p.w+30} ${p.h+30}`})();
 const positions:Record<Exclude<AnalysisFocus,'whole'>,AnalysisPoint>=portrait?{analysis:[0,9.4,0],amounts:[0,4.6,0],inference:[0,0,0]}:{analysis:[-4.3,0,0],amounts:[0,0,0],inference:[4.3,0,0]};
 const points:AnalysisPoint[]=[];
 for(const key of['analysis','amounts','inference']as const)if(focus==='whole'||focus===key){const p=positions[key];for(const x of[-2.2,2.2])for(const y of[-1.2,4.8])for(const z of[-.6,.6])points.push([p[0]+x,p[1]+y,p[2]+z]);}
 const target:AnalysisPoint=portrait?[0,focus==='whole'?6.5:positions[focus][1]+1.8,0]:[focus==='whole'?0:positions[focus][0],1.8,0];
 return{svgPanels,viewBox,positions,points,target,offset:(portrait?[4,6,26]:[7,9,25])as AnalysisPoint};
}
