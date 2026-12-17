/** CL-0151: bounded inference from rounded composition and separately supplied molar-mass information. */
import{decimalRatio as D,ratioAdd as add,ratioSubtract as sub,ratioMultiply as mul,ratioDivide as div,ratioCompare as cmp,ratioNumber as num,type StoichiometricRational as R}from'./stoichiometricRational';
export const formulaAtomicContributions={C:12.011,H:1.008,O:15.999}as const;
export type FormulaElement=keyof typeof formulaAtomicContributions;
export const formulaAnalysisKits={
 peroxide:{name:'Hydrogen peroxide composition',counts:{H:2,O:2}},
 ethene:{name:'Ethene composition',counts:{C:2,H:4}},
 benzene:{name:'Benzene composition',counts:{C:6,H:6}},
 glucose:{name:'Glucose composition',counts:{C:6,H:12,O:6}},
 ethanoic:{name:'Ethanoic acid composition',counts:{C:2,H:4,O:2}}
}as const;
export type FormulaKit=keyof typeof formulaAnalysisKits;
export interface EmpiricalInputs{kit:FormulaKit;sampleG:number;percentGrid:.01|.1|1;independentMassAvailable:boolean;independentMolarGmol:number;molarGrid:.1|1|10;proposedMultiplier:number;seconds:number}
export const defaultEmpiricalInputs:EmpiricalInputs={kit:'glucose',sampleG:10,percentGrid:.1,independentMassAvailable:false,independentMolarGmol:180.156,molarGrid:.1,proposedMultiplier:1,seconds:0};
export const empiricalLimits={maximumPrimitiveSubscript:12,maximumMolecularMultiplier:12,durationSeconds:200,analysisRevealS:35,molarRevealS:150}as const;
const zero=D(0),hundred=D(100),half=D(.5);
type Counts=Partial<Record<FormulaElement,number>>;
const gcd=(a:number,b:number):number=>b?gcd(b,a%b):a;
const exact=(v:R)=>({numerator:v.n.toString(),denominator:v.d.toString()});
const sum=(xs:R[])=>xs.reduce(add,zero);
function molar(counts:Counts){return sum((Object.entries(counts)as[FormulaElement,number][]).map(([e,n])=>mul(D(n),D(formulaAtomicContributions[e]))));}
export function empiricalFormulaText(counts:Counts){return(['C','H','O']as const).filter(e=>counts[e]!==undefined).map(e=>e+(counts[e]===1?'':counts[e])).join('');}
export function reduceEmpiricalCounts(raw:unknown){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Positive elemental counts required');const entries=Object.entries(raw);if(!entries.length)throw Error('No elemental counts');
 for(const[e,n]of entries)if(!Object.hasOwn(formulaAtomicContributions,e)||typeof n!=='number'||!Number.isSafeInteger(n)||n<1||n>1e6)throw Error('Unsupported element or invalid atom count');
 const factor=entries.map(([,n])=>n as number).reduce(gcd);const counts=Object.fromEntries(entries.map(([e,n])=>[e,(n as number)/factor]))as Counts;return{counts,factor,formula:empiricalFormulaText(counts)};
}
export function validateEmpiricalInputs(raw:unknown):EmpiricalInputs{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Composition settings required');const q=raw as Record<string,unknown>;
 if(typeof q.kit!=='string'||!Object.hasOwn(formulaAnalysisKits,q.kit))throw Error('Unknown analysis reference');
 for(const[k,lo,hi]of[['sampleG',.001,50],['independentMolarGmol',.001,500],['seconds',0,200]]as const){const v=q[k];if(typeof v!=='number'||!Number.isFinite(v)||v<lo||v>hi)throw Error(`Invalid ${k}`);}
 if(typeof q.independentMassAvailable!=='boolean'||typeof q.percentGrid!=='number'||![.01,.1,1].includes(q.percentGrid)||typeof q.molarGrid!=='number'||![.1,1,10].includes(q.molarGrid)||typeof q.proposedMultiplier!=='number'||!Number.isInteger(q.proposedMultiplier)||q.proposedMultiplier<1||q.proposedMultiplier>12)throw Error('Invalid information, resolution or multiplier');
 return{kit:q.kit as FormulaKit,sampleG:q.sampleG as number,percentGrid:q.percentGrid as .01|.1|1,independentMassAvailable:q.independentMassAvailable,independentMolarGmol:q.independentMolarGmol as number,molarGrid:q.molarGrid as .1|1|10,proposedMultiplier:q.proposedMultiplier,seconds:q.seconds as number};
}
function quantize(value:R,grid:R){const quotient=div(value,grid),index=(2n*quotient.n+quotient.d)/(2n*quotient.d);return mul({n:index,d:1n},grid);}
const inside=(x:R,lo:R,hi:R)=>cmp(x,lo)>=0&&cmp(x,hi)<0;
const ramp=(t:number,a:number,b:number)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
interface Candidate{counts:Counts;formula:string;molar:R}
interface Analysis{M:R;elements:FormulaElement[];truePercent:R[];readPercent:R[];lower:R[];upper:R[];candidates:Candidate[]}
const cache=new Map<string,Analysis>();
function analysisFor(kit:FormulaKit,gridValue:number):Analysis{
 const key=`${kit}:${gridValue}`,hit=cache.get(key);if(hit)return hit;
 const counts=formulaAnalysisKits[kit].counts as Counts,elements=(['C','H','O']as const).filter(e=>counts[e]!==undefined),M=molar(counts),grid=D(gridValue),truePercent=elements.map(e=>div(mul(hundred,mul(D(counts[e]!),D(formulaAtomicContributions[e]))),M)),readPercent=truePercent.map(v=>quantize(v,grid)),lower=readPercent.map(v=>sub(v,mul(grid,half))),upper=readPercent.map(v=>add(v,mul(grid,half))),candidates:Candidate[]=[];
 function visit(vector:number[]){
  if(vector.length<elements.length){for(let i=1;i<=12;i++)visit([...vector,i]);return;}
  if(vector.reduce(gcd)!==1)return;const c=Object.fromEntries(elements.map((e,i)=>[e,vector[i]]))as Counts,cm=molar(c);
  if(elements.every((e,i)=>inside(div(mul(hundred,mul(D(vector[i]),D(formulaAtomicContributions[e]))),cm),lower[i],upper[i])))candidates.push({counts:c,formula:empiricalFormulaText(c),molar:cm});
 }
 visit([]);candidates.sort((a,b)=>cmp(a.molar,b.molar)||a.formula.localeCompare(b.formula));
 const result={M,elements,truePercent,readPercent,lower,upper,candidates};cache.set(key,result);return result;
}
export function empiricalFormulaState(raw:EmpiricalInputs=defaultEmpiricalInputs){
 const q=validateEmpiricalInputs(raw),a=analysisFor(q.kit,q.percentGrid),source=formulaAnalysisKits[q.kit],reduced=reduceEmpiricalCounts(source.counts),mass=D(q.sampleG),massGrid=D(q.molarGrid),massRead=quantize(D(q.independentMolarGmol),massGrid),rawMassLow=sub(massRead,mul(massGrid,half)),massLow=cmp(rawMassLow,zero)<0?zero:rawMassLow,massHigh=add(massRead,mul(massGrid,half));
 const reportedMasses=a.readPercent.map(p=>div(mul(mass,p),hundred)),reportedMoles=reportedMasses.map((m,i)=>div(m,D(formulaAtomicContributions[a.elements[i]]))),smallest=reportedMoles.reduce((x,y)=>cmp(x,y)<0?x:y);
 const entries=a.elements.map((element,i)=>({element,referenceCount:(source.counts as Counts)[element]!,elementalMolarGmol:formulaAtomicContributions[element],truePercent:num(a.truePercent[i]),reportedPercent:num(a.readPercent[i]),percentLower:num(a.lower[i]),percentUpper:num(a.upper[i]),referenceMassG:num(div(mul(mass,a.truePercent[i]),hundred)),reportedMassG:num(reportedMasses[i]),reportedAmountMol:num(reportedMoles[i]),normalizedRatio:cmp(smallest,zero)>0?num(div(reportedMoles[i],smallest)):null,displayAssemblyFraction:ramp(q.seconds,35+i*80/a.elements.length,35+(i+1)*80/a.elements.length)}));
 const molecularCandidates:{empiricalCounts:Counts;empiricalFormula:string;factor:number;molecularCounts:Counts;molecularFormula:string;molarMassGmol:number}[]=[];
 if(q.independentMassAvailable)for(const c of a.candidates)for(let factor=1;factor<=12;factor++)if(inside(mul(c.molar,D(factor)),massLow,massHigh)){
  const molecularCounts=Object.fromEntries(Object.entries(c.counts).map(([e,n])=>[e,n!*factor]))as Counts;
  molecularCandidates.push({empiricalCounts:{...c.counts},empiricalFormula:c.formula,factor,molecularCounts,molecularFormula:empiricalFormulaText(molecularCounts),molarMassGmol:num(mul(c.molar,D(factor)))});
 }
 const resolved=a.candidates.length===1?a.candidates[0]:molecularCandidates.length===1?{counts:molecularCandidates[0].empiricalCounts,formula:molecularCandidates[0].empiricalFormula,molar:molar(molecularCandidates[0].empiricalCounts)}:null;
 const proposedCounts=resolved?Object.fromEntries(Object.entries(resolved.counts).map(([e,n])=>[e,n!*q.proposedMultiplier]))as Counts:null,proposedM=resolved?mul(resolved.molar,D(q.proposedMultiplier)):null;
 const percentSum=sum(a.readPercent),referenceMasses=a.truePercent.map(p=>div(mul(mass,p),hundred));
 return{inputs:q,referenceName:source.name,referenceMolecularCounts:{...source.counts},referenceMolecularFormula:empiricalFormulaText(source.counts),referenceMolarMassGmol:num(a.M),referenceMolarMassExact:exact(a.M),referenceEmpiricalCounts:reduced.counts,referenceEmpiricalFormula:reduced.formula,referenceMultiplier:reduced.factor,entries,
  reportedPercentSum:num(percentSum),reportedMassSumG:num(sum(reportedMasses)),reportedMassDifferenceG:num(sub(sum(reportedMasses),mass)),referenceMassResidualG:num(sub(sum(referenceMasses),mass)),referencePercentResidual:num(sub(sum(a.truePercent),hundred)),
  empiricalCandidates:a.candidates.map(c=>({counts:{...c.counts},formula:c.formula,molarMassGmol:num(c.molar)})),empiricalDecision:a.candidates.length===0?'none_within_bounds':a.candidates.length===1?'unique_within_bounds':'ambiguous_within_bounds',
  independentMassReadPredictionGmol:num(massRead),independentMassLowerPredictionGmol:num(massLow),independentMassUpperPredictionGmol:num(massHigh),independentMassRevealed:q.independentMassAvailable&&q.seconds>=150,observedIndependentMassGmol:q.independentMassAvailable&&q.seconds>=150?num(massRead):null,
  molecularCandidates,molecularDecision:!q.independentMassAvailable?'mass_not_supplied':molecularCandidates.length===0?'none_within_bounds':molecularCandidates.length===1?'unique_within_bounds':'ambiguous_within_bounds',
  resolvedEmpiricalForProposal:resolved?.formula??null,proposedCounts,proposedFormula:proposedCounts?empiricalFormulaText(proposedCounts):null,proposedMolarGmol:proposedM?num(proposedM):null,proposalMatchesMass:q.independentMassAvailable&&proposedM!==null?inside(proposedM,massLow,massHigh):null,
  analysisRevealed:q.seconds>=35,phase:q.seconds<35?'Identify the supplied reference analysis':q.seconds<115?'Convert elemental masses into molar amounts':q.seconds<150?'Inspect primitive integer ratios and compatible candidates':'Use independent molar-mass information to constrain the molecular multiplier',durationSeconds:200,
  scope:'Supplied reference analysis, not a simulated combustion, spectroscopy or chemical separation assay. Kit names identify source compositions; edited independent molar masses are hypothetical additional information, not validated assays of the named reference substance. Conventional elemental molar contributions are declared instructional inputs. Rounded elemental percentages are independent positive-half-up reporting cells; their displayed sum need not be 100 and is not silently normalized. Percentage grids are absolute percentage points, not relative percentage errors. Reference elemental mass closes exactly; reported mass sums can differ because of rounding. Candidate search is bounded to positive primitive subscripts 1–12 for the reference active elements and molecular multipliers 1–12. Compatibility within those bounds is not chemical-species, valence, purity or structural identification. Composition alone cannot select a molecular multiplier. Separately supplied molar mass is an additional constraint, not derived from the composition percentages. Readout cells cover rounding only, not certified uncertainty. Empirical count groups are accounting ratios, not physically separate molecules inside a larger molecule. No connectivity, bond-length or isomer inference. Reveal and display-assembly timing are educational staging, not instrument kinetics. Class 9 placement is editorial pending official mapping.'};
}
export function empiricalFormulaGuide(t:number){if(!Number.isFinite(t)||t<0||t>200)throw Error('Invalid empirical-formula guide clock');const inputs={...defaultEmpiricalInputs,independentMassAvailable:t>=150,proposedMultiplier:t>=170?6:1,seconds:t};return{inputs,caption:t<35?'Read the supplied elemental analysis. Mass percentage is not atom percentage.':t<115?'Convert each elemental mass to moles using its own molar mass. Compare all amounts on one molar basis.':t<150?'Reduce to a primitive integer ratio and inspect every compatible candidate within the stated bounds. Do not force a unique formula from rounded data.':t<170?'Introduce independent molar-mass information. One empirical count group does not fit this reporting cell; test integer multiples instead of blindly rounding a quotient.':'Six CH2O count groups give C6H12O6 and a reference molar mass inside the supplied reporting cell. These are accounting groups, not separate molecules inside a larger molecule; structure and isomers remain unresolved.'};}
export function empiricalFormulaSequence(t:number,raw:EmpiricalInputs){if(!Number.isFinite(t)||t<0||t>120)throw Error('Invalid selected formula clock');return{inputs:{...validateEmpiricalInputs(raw),seconds:t*200/120}};}
