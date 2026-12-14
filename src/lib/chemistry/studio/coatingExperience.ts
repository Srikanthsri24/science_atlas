import{coatingState,coatingCases,coatingNames,coatingReference as c,defaultCoatingInputs,type CoatingInputs,type CoatingCase}from'../corrosionCoatings';
import{coatingGeometry}from'../corrosionCoatingsGeometry';
import{coatingReport,validateCoatingRecord,type CoatingCalculation}from'../corrosionCoatingsRecord';
export{coatingCases,coatingNames};
const n=(v:number)=>v===0?'0':Number(v.toPrecision(12)).toString();
export type CoatingStudioView=CoatingInputs&{kind:CoatingCase;inspect:boolean;portrait:boolean;cutaway:boolean};
export function coatingInputs(q:CoatingInputs):CoatingInputs{return{ironG:q.ironG,waterMl:q.waterMl,chamberMl:q.chamberMl,oxygenFraction:q.oxygenFraction,bareCoefficientPerDay:q.bareCoefficientPerDay,relativeTransmission:q.relativeTransmission,exposedFraction:q.exposedFraction,timeDays:q.timeDays}}
export function coatingExperience(q:CoatingInputs,kind:CoatingCase){const s=coatingGeometry(q,kind);return{...s,massClosureG:s.totalG-s.initialTotalG,phase:s.waterExhausted?'Available water exhausted':s.zones.every(z=>z.activeWeight===0)?'No active iron-access channel':s.segments.some(x=>x.event==='exposed exhausted')?'Exposed iron exhausted · covered channel remains':q.timeDays===0?'Fresh matched preparation':'Finite oxygen shared by active zones'}}
export function coatingStudioCalculations(q:CoatingInputs,kind:CoatingCase){
 const s=coatingState(q,kind),blocks:CoatingCalculation[]=[];
 const step=(title:string,formula:string,substitution:string,value:number,unit:string)=>blocks.push({title,formula,substitution,result:`${n(value)} ${unit}`});
 step('Initial iron amount','nFe₀ = mFe₀/MFe',`${n(q.ironG)}/${c.ironMolarG}`,s.initialIronMol,'mol Fe');
 step('Initial available water','nW₀ = ρW VW₀/MW',`${c.waterDrawingDensityGml} × ${n(q.waterMl)}/${c.waterMolarG}`,s.initialWaterMol,'mol H₂O');
 step('Initial metal volume','VFe₀ = mFe₀/ρFe',`${n(q.ironG)}/${c.ironDrawingDensityGml}`,q.ironG/c.ironDrawingDensityGml,'mL');
 step('Inert film volume','Vfilm = (1−f)Aface hfilm',`(1−${n(s.exposed)}) × ${c.faceWidthCm} × ${c.faceDepthCm} × ${c.filmThicknessCm}`,s.coatingVolumeMl,'mL; chosen uniform film');
 step('Inert film mass','mfilm = ρfilm Vfilm',`${c.filmDrawingDensityGml} × ${n(s.coatingVolumeMl)}`,s.coatingG,'g; retained unchanged');
 step('Initial gas space','Vgas₀ = Vcell−VFe₀−VW₀−Vfilm',`${n(q.chamberMl)}−${n(q.ironG/c.ironDrawingDensityGml)}−${n(q.waterMl)}−${n(s.coatingVolumeMl)}`,s.initialGasVolumeMl,'mL');
 step('Initial gas amount','ngas₀ = P₀(Vgas₀/1000)/(RT)',`${c.initialPressureKPa} × (${n(s.initialGasVolumeMl)}/1000)/(${c.gasConstantLKPaMolK} × ${c.temperatureK})`,s.initialGasMol,'mol O₂/N₂ reference');
 step('Initial oxygen amount','nO₂₀ = yO₂₀ ngas₀',`${n(q.oxygenFraction)} × ${n(s.initialGasMol)}`,s.initialOxygenMol,'mol O₂');
 step('Inert gas amount','nN₂ = (1−yO₂₀)ngas₀',`(1−${n(q.oxygenFraction)}) × ${n(s.initialGasMol)}`,s.inertMol,'mol N₂');
 step('Initial exposed-zone iron','nFe,e₀ = f nFe₀',`${n(s.exposed)} × ${n(s.initialIronMol)}`,s.initialZoneIronMol[0],'mol Fe');
 step('Initial covered-zone iron','nFe,c₀ = (1−f)nFe₀',`(1−${n(s.exposed)}) × ${n(s.initialIronMol)}`,s.initialZoneIronMol[1],'mol Fe');
 step('Chosen exposed-zone weight','we = f',n(s.exposed),s.weights[0],'dimensionless; zero after local iron exhaustion');
 step('Chosen covered-zone weight','wc = (1−f)p',`(1−${n(s.exposed)}) × ${n(s.transmission)}`,s.weights[1],'dimensionless; relative access, not measured permeability');
 let previousUsed:[number,number]=[0,0];
 s.segments.forEach((seg,i)=>{
  const prefix=`Interval ${i+1} · `,W=seg.weights[0]+seg.weights[1],lambda=q.bareCoefficientPerDay*W;
  const local=seg.weights.map((w,j)=>w>0?Math.max(0,.75*s.initialZoneIronMol[j]-previousUsed[j])*W/w:Infinity);
  const waterLimit=Math.max(0,1.5*s.initialWaterMol-previousUsed[0]-previousUsed[1]);
  const delta=Math.min(seg.oxygenStartMol,waterLimit,...local),eventTime=delta<seg.oxygenStartMol?-Math.log1p(-delta/seg.oxygenStartMol)/lambda:Infinity;
  const show=(v:number)=>Number.isFinite(v)?n(v):'inactive channel';
  step(prefix+'active access','W = we,active + wc,active',`${n(seg.weights[0])}+${n(seg.weights[1])}`,W,'dimensionless');
  step(prefix+'chosen coefficient','λ = kbare W',`${n(q.bareCoefficientPerDay)} × ${n(W)}`,lambda,'day⁻¹');
  step(prefix+'oxygen-consumption bound','ΔO₂limit = min(O₂start,water budget,local exposed bound,local covered bound)',`min(${n(seg.oxygenStartMol)},${n(waterLimit)},${show(local[0])},${show(local[1])}); local bound=0.75 nFe,remaining W/wi`,delta,'mol O₂; calculated bound, not a future observation');
  if(Number.isFinite(eventTime))step(prefix+'calculated event delay','τevent = −ln(1−ΔO₂limit/O₂start)/λ',`−ln(1−${n(delta)}/${n(seg.oxygenStartMol)})/${n(lambda)}`,eventTime,'days from interval start');
  else blocks.push({title:prefix+'calculated event delay',formula:'Oxygen approaches zero asymptotically when no earlier finite inventory event occurs.',substitution:`ΔO₂limit=${n(delta)} mol; O₂start=${n(seg.oxygenStartMol)} mol`,result:'No finite exhaustion event from oxygen depletion alone.'});
  step(prefix+'elapsed interval','Δt = min(remaining observed days,calculated event delay)',`min(${n(q.timeDays-seg.startDay)},${Number.isFinite(eventTime)?n(eventTime):'no finite event'})`,seg.endDay-seg.startDay,`days; ${seg.event}`);
  step(prefix+'oxygen at interval end','O₂end = O₂start exp(−λ Δt)',`${n(seg.oxygenStartMol)} × exp(−${n(lambda)} × ${n(seg.endDay-seg.startDay)})`,seg.oxygenEndMol,'mol O₂; exhaustion-event inventory snapped exactly');
  const used=seg.oxygenUsedByZone[0]+seg.oxygenUsedByZone[1];
  step(prefix+'oxygen consumed','ΔO₂ = O₂start−O₂end',`${n(seg.oxygenStartMol)}−${n(seg.oxygenEndMol)}`,used,'mol O₂');
  step(prefix+'exposed-zone consumption','ΔO₂,e = ΔO₂ we,active/W',`${n(used)} × ${n(seg.weights[0])}/${n(W)}`,seg.oxygenUsedByZone[0],'mol O₂');
  step(prefix+'covered-zone consumption','ΔO₂,c = ΔO₂ wc,active/W',`${n(used)} × ${n(seg.weights[1])}/${n(W)}`,seg.oxygenUsedByZone[1],'mol O₂');
  previousUsed=[previousUsed[0]+seg.oxygenUsedByZone[0],previousUsed[1]+seg.oxygenUsedByZone[1]];
 });
 for(const [i,label] of ['Exposed','Covered'].entries()){
  const z=s.zones[i];
  step(`${label}-zone reacted iron`,'ξzone = ΣΔO₂,zone/0.75',`${n(z.oxygenUsedMol)}/0.75`,z.reactedIronMol,'mol Fe');
  step(`${label}-zone iron remaining`,'mFe,zone = (nFe,zone₀−ξzone)MFe',`(${n(z.initialIronMol)}−${n(z.reactedIronMol)}) × ${c.ironMolarG}`,z.ironLeftG,'g Fe; finite local inventory');
  step(`${label}-zone product`,'mproduct,zone = ξzone MFeOOH',`${n(z.reactedIronMol)} × ${c.productMolarG}`,z.productG,'g FeOOH equivalent');
 }
 step('Total reacted iron','ξ = ξexposed+ξcovered',`${n(s.zones[0].reactedIronMol)}+${n(s.zones[1].reactedIronMol)}`,s.reactedIronMol,'mol Fe');
 step('Total retained product','mproduct = mproduct,e+mproduct,c',`${n(s.zones[0].productG)}+${n(s.zones[1].productG)}`,s.productG,'g; all product retained attached');
 step('Oxygen remaining','nO₂ = nO₂₀−ΣΔO₂',`${n(s.initialOxygenMol)}−${n(s.oxygenUsedMol)}`,s.oxygenLeftMol,'mol O₂; stable interval exponential');
 step('Water remaining','mW = (nW₀−(2/3)ΣΔO₂)MW',`(${n(s.initialWaterMol)}−(2/3) × ${n(s.oxygenUsedMol)}) × ${c.waterMolarG}`,s.waterLeftG,'g; zero at shared-water exhaustion');
 step('Current metal volume','VFe = mFe/ρFe',`${n(s.ironLeftG)}/${c.ironDrawingDensityGml}`,s.metalVolumeMl,'mL');
 step('Current product volume','Vproduct = mproduct/ρproduct',`${n(s.productG)}/${c.productDrawingDensityGml}`,s.productVolumeMl,'mL; chosen drawing density');
 step('Current gas space','Vgas = Vcell−VFe−Vproduct−VW−Vfilm',`${n(q.chamberMl)}−${n(s.metalVolumeMl)}−${n(s.productVolumeMl)}−${n(s.waterLeftG/c.waterDrawingDensityGml)}−${n(s.coatingVolumeMl)}`,s.gasVolumeMl,'mL');
 step('Current dry-gas pressure','P = (nO₂+nN₂)RT/(Vgas/1000)',`(${n(s.oxygenLeftMol)}+${n(s.inertMol)}) × ${c.gasConstantLKPaMolK} × ${c.temperatureK}/(${n(s.gasVolumeMl)}/1000)`,s.pressureKPa,'kPa; no vapour/dissolved oxygen storage');
 step('Retained specimen including film','mspecimen = mFe+mproduct+mfilm',`${n(s.ironLeftG)}+${n(s.productG)}+${n(s.coatingG)}`,s.specimenG,'g');
 step('Whole-cell material mass','mtotal = mspecimen+mW+mO₂+mN₂',`${n(s.specimenG)}+${n(s.waterLeftG)}+${n(s.oxygenLeftMol*c.oxygenMolarG)}+${n(s.inertMol*c.inertMolarG)}`,s.totalG,'g; cell/wick/mask hardware excluded consistently');
 step('Initial whole-cell material mass','mtotal₀ = mFe₀+mW₀+mO₂₀+mN₂+mfilm',`${n(q.ironG)}+${n(q.waterMl)}+${n(s.initialOxygenMol*c.oxygenMolarG)}+${n(s.inertMol*c.inertMolarG)}+${n(s.coatingG)}`,s.initialTotalG,'g; equals current whole-cell material mass');
 step('Current chosen oxygen consumption rate','rO₂ = kbare (we,active+wc,active)nO₂',`${n(q.bareCoefficientPerDay)} × (${n(s.zones[0].activeWeight)}+${n(s.zones[1].activeWeight)}) × ${n(s.oxygenLeftMol)}`,s.currentOxygenRateMolDay,'mol O₂/day; not measured corrosion-rate calibration');
 return blocks;
}
export const coatingStudioWorking=(q:CoatingInputs,kind:CoatingCase)=>coatingStudioCalculations(q,kind).map(x=>`${x.title}: ${x.formula}. Substitution: ${x.substitution}. Result: ${x.result}.`).join('\n');
export const validateCoatingStudioRecord=(raw:unknown)=>({version:1 as const,...validateCoatingRecord(raw)});
const esc=(v:string)=>v.replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]!));
export function coatingStudioReport(raw:unknown){const r=validateCoatingRecord(raw),html=coatingReport(r),a=html.indexOf('<h2>Worked calculations</h2>'),b=html.indexOf('<h2>Result, conclusion and limitations</h2>');return(html.slice(0,a)+'<h2>Worked calculations</h2><p>Up to12significant digits retain computational precision, not measured accuracy. The240s guide and120s manual presentation are time-lapse references spanning chosen days, not measured coating lifetimes.</p>'+r.trials.map((t,i)=>`<h3>Trial ${i+1}: ${esc(coatingNames[t.kind])}</h3><ol>${coatingStudioCalculations(t,t.kind).map(x=>`<li><b>${esc(x.title)}</b><p>${esc(x.formula)}</p><p>Substitution: ${esc(x.substitution)}</p><p>Result: ${esc(x.result)}</p></li>`).join('')}</ol>`).join('')+html.slice(b)).replace('<meta charset="utf-8">','<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">')}
export function coatingStudioGuide(t:number){if(!Number.isFinite(t)||t<0||t>240)throw new RangeError('Guide0–240s required');const stage=t<12?0:t<65?1:t<100?2:t<125?3:t<150?4:t<175?5:t<200?6:t<225?7:8;const kind:CoatingCase=stage===1?'bare':stage===3?'intact':stage===4?'ideal':'scratched';const patch=stage===5?{relativeTransmission:0}:stage===6?{waterMl:0}:stage===7?{waterMl:.001}:{};const timeDays=stage===0?0:stage===1?(t-12)/53*30:stage===2?(t-65)/35*30:30;return{q:{...defaultCoatingInputs,...patch,timeDays},kind,inspect:stage!==0&&stage!==8,stage,caption:['Prepare four sealed reference cells with equal initial iron. Film occupies accounted volume and mass; each cell has its own initial inventory.','Follow a fresh bare reference. The selected oxygen and water pathway consumes iron and retains FeOOH-equivalent product. Days are illustrative time-lapse coordinates.','Prepare the exposed-strip reference and follow two finite local iron zones sharing oxygen. The exposed zone can exhaust while covered iron remains.','Inspect a fresh intact generic barrier at day30. A small chosen transmission slows this reference access; it is not measured paint permeability.','Inspect the ideal blocking reference. Zero access gives no reaction here, not permanent protection by every real coating.','Prepare a fresh zero-transmission exposed-strip comparison. Exposed iron can react while covered iron remains excluded; no under-film transport is solved.','Prepare a fresh dry control. Without available water the chosen pathway cannot proceed; this does not exclude every corrosion mechanism.','Prepare a fresh limited-water comparison. The shared water inventory may exhaust before both local iron inventories. Product remains accounted.','Restore the default matched comparison at day30. Separate exposed metal, covered metal, product and inert film; check each own sealed-cell mass before concluding.'][stage]}}
