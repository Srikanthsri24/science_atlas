import{airState,airBoundaries,airBoundaryNames,airReference as c,defaultAirInputs,type AirInputs,type AirBoundary}from'../airExpansion';
import{airGeometry,airCrossSectionCm2}from'../airExpansionGeometry';
import{airReport,validateAirRecord,type AirCalculation}from'../airExpansionRecord';
export{airBoundaries,airBoundaryNames};
const n=(v:number)=>v===0?'0':Number(v.toPrecision(12)).toString();
export type AirStudioView=AirInputs&{boundary:AirBoundary;inspect:boolean;portrait:boolean};
export function airInputs(q:AirInputs):AirInputs{return{initialVolumeMl:q.initialVolumeMl,initialPressureKPa:q.initialPressureKPa,initialC:q.initialC,targetC:q.targetC,conductanceWK:q.conductanceWK,timeSeconds:q.timeSeconds,program:q.program}}
export function airExperience(q:AirInputs,boundary:AirBoundary){const s=airGeometry(q,boundary);return{...s,phase:s.heatRateW>0?'Heat enters the closed air':s.heatRateW<0?'Heat leaves the closed air':'Equal gas and jacket temperature'}}
export function airStudioCalculations(q:AirInputs,boundary:AirBoundary){
 const s=airState(q,boundary),blocks:AirCalculation[]=[];
 const step=(title:string,formula:string,substitution:string,value:number,unit:string)=>blocks.push({title,formula,substitution,result:`${n(value)} ${unit}`});
 step('Initial absolute temperature','T₀ = θ₀+273.15',`${n(q.initialC)}+273.15`,s.initialK,'K');
 step('Selected jacket absolute temperature','Tj,target = θj,target+273.15',`${n(q.targetC)}+273.15`,s.targetK,'K');
 step('Closed gas amount','n = P₀(V₀/1000)/(RT₀)',`${n(q.initialPressureKPa)} × (${n(q.initialVolumeMl)}/1000)/(${c.R} × ${n(s.initialK)})`,s.amountMol,'mol; retained unchanged');
 step('Process molar heat capacity',boundary==='piston'?'Cp = 3.5R':'Cv = 2.5R',`${boundary==='piston'?3.5:2.5} × ${c.R}`,s.molarCapacity,'J/(mol K); chosen ideal-diatomic reference');
 step('Process thermal capacity','C = n Cprocess',`${n(s.amountMol)} × ${n(s.molarCapacity)}`,s.thermalCapacityJK,'J/K');
 step('Thermal time constant','τ = C/G',`${n(s.thermalCapacityJK)}/${n(q.conductanceWK)}`,s.tauSeconds,'s; G is chosen, not measured calibration');
 s.segments.forEach((seg,i)=>{
  const prefix=`Interval ${i+1} · `,dt=seg.endSeconds-seg.startSeconds;
  step(prefix+'elapsed duration','Δt = tend−tstart',`${n(seg.endSeconds)}−${n(seg.startSeconds)}`,dt,'s');
  step(prefix+'jacket temperature','Tj = prescribed jacket °C+273.15',`${n(seg.bathK-c.kelvinOffset)}+273.15`,seg.bathK,'K; externally thermostatted');
  step(prefix+'starting gas temperature','Tstart = preceding gas state',n(seg.gasStartK),seg.gasStartK,'K; continuous at jacket switch');
  step(prefix+'gas temperature change','ΔT = (Tj−Tstart)[1−exp(−Δt/τ)]',`(${n(seg.bathK)}−${n(seg.gasStartK)}) × [1−exp(−${n(dt)}/${n(s.tauSeconds)})]`,seg.deltaK,'K; signed heating/cooling');
  step(prefix+'ending gas temperature','Tend = Tstart+ΔT',`${n(seg.gasStartK)}+(${n(seg.deltaK)})`,seg.gasEndK,'K');
  step(prefix+'heat into gas','Qinterval = n Cprocess ΔT',`${n(s.amountMol)} × ${n(s.molarCapacity)} × (${n(seg.deltaK)})`,seg.heatJ,'J; negative when heat leaves');
  step(prefix+'work by gas',boundary==='piston'?'Winterval = nR ΔT':'Winterval = 0 at fixed volume',boundary==='piston'?`${n(s.amountMol)} × ${c.R} × (${n(seg.deltaK)})`:'Rigid boundary: ΔV=0',seg.workJ,'J; negative for compression');
  step(prefix+'internal-energy change','ΔUinterval = n Cv ΔT',`${n(s.amountMol)} × ${n(c.molarCv)} × (${n(seg.deltaK)})`,seg.internalChangeJ,'J');
 });
 step('Total gas temperature change','ΔTtotal = Tgas−T₀',`${n(s.gasK)}−${n(s.initialK)}`,s.deltaK,'K; stable exponential residual retained');
 step('Current gas absolute temperature','Tgas = T₀+ΔTtotal',`${n(s.initialK)}+(${n(s.deltaK)})`,s.gasK,'K');
 step('Current gas Celsius temperature','θgas = Tgas−273.15',`${n(s.gasK)}−273.15`,s.gasC,'°C');
 step('Current jacket temperature','θj = current prescribed jacket K−273.15',`${n(s.bathK)}−273.15`,s.bathC,'°C; not assumed equal to gas temperature');
 step('Volume change',boundary==='piston'?'ΔV = V₀ ΔTtotal/T₀':'ΔV = 0 at rigid boundary',boundary==='piston'?`${n(q.initialVolumeMl)} × (${n(s.deltaK)})/${n(s.initialK)}`:'Fixed initial volume',s.volumeChangeMl,'mL');
 step('Current gas volume','V = V₀+ΔV',`${n(q.initialVolumeMl)}+(${n(s.volumeChangeMl)})`,s.volumeMl,'mL');
 step('Absolute-pressure change',boundary==='rigid'?'ΔP = P₀ ΔTtotal/T₀':'ΔP = 0 for imposed constant pressure',boundary==='rigid'?`${n(q.initialPressureKPa)} × (${n(s.deltaK)})/${n(s.initialK)}`:'Frictionless quasistatic moving boundary',s.pressureChangeKPa,'kPa');
 step('Current absolute pressure','P = P₀+ΔP',`${n(q.initialPressureKPa)}+(${n(s.pressureChangeKPa)})`,s.pressureKPa,'kPa; absolute, not gauge pressure');
 step('Net heat into gas','Qnet = n Cprocess ΔTtotal',`${n(s.amountMol)} × ${n(s.molarCapacity)} × (${n(s.deltaK)})`,s.heatJ,'J; sum of signed interval heat');
 step('Net work by gas',boundary==='piston'?'Wnet = P₀ ΔV/1000':'Wnet = 0 at fixed volume',boundary==='piston'?`${n(q.initialPressureKPa)} × (${n(s.volumeChangeMl)})/1000`:'ΔV=0',s.workJ,'J; kPa mL/1000 converts to J');
 step('Net internal-energy change','ΔU = n Cv ΔTtotal',`${n(s.amountMol)} × ${n(c.molarCv)} × (${n(s.deltaK)})`,s.internalChangeJ,'J');
 step('Current heat-flow rate','Q̇ = G(Tj−Tgas)',`${n(q.conductanceWK)} × (${n(s.bathK)}−${n(s.gasK)})`,s.heatRateW,'W; sign changes immediately when jacket switches');
 step('Current gas-temperature rate','dT/dt = Q̇/(n Cprocess)',`${n(s.heatRateW)}/${n(s.thermalCapacityJK)}`,s.temperatureRateKs,'K/s');
 step('Closed gas mass','m = n M ×1000',`${n(s.amountMol)} × ${c.molarMassKg} ×1000`,s.massG,'g; chosen mean molar mass');
 step('Gas density','ρ = m/(V/1000)',`${n(s.massG)}/(${n(s.volumeMl)}/1000)`,s.densityGL,'g/L');
 step('Gas-column height','h = V/A128',`${n(s.volumeMl)}/${n(airCrossSectionCm2)}`,s.volumeMl/airCrossSectionCm2,'cm; actual polygonal area');
 step('Pressure-volume energy','PV = P(V/1000)',`${n(s.pressureKPa)} × (${n(s.volumeMl)}/1000)`,s.pressureVolumeJ,'J');
 step('Ideal-gas energy expression','nRT = n R Tgas',`${n(s.amountMol)} × ${c.R} × ${n(s.gasK)}`,s.idealGasJ,'J; equals PV');
 step('First-law check','Qnet−Wnet−ΔU',`${n(s.heatJ)}−(${n(s.workJ)})−(${n(s.internalChangeJ)})`,Math.abs(s.firstLawResidualJ)<1e-12?0:s.firstLawResidualJ,'J; numerical residual below1e-12 J displayed as0');
 step('Molecular rms speed reference','vrms = √(3RTgas/M)',`√(3 × ${c.R} × ${n(s.gasK)}/${c.molarMassKg})`,s.rmsSpeedMS,'m/s; not visible piston speed or bulk flow');
 return blocks;
}
export const validateAirStudioRecord=(raw:unknown)=>({version:1 as const,...validateAirRecord(raw)});
export const airStudioWorking=(q:AirInputs,boundary:AirBoundary)=>airStudioCalculations(q,boundary).map(x=>`${x.title}: ${x.formula}. Substitution: ${x.substitution}. Result: ${x.result}.`).join('\n');
const esc=(v:string)=>v.replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]!));
export function airStudioReport(raw:unknown){const r=validateAirRecord(raw),html=airReport(r),a=html.indexOf('<h2>Formula substitutions and worked results</h2>'),b=html.indexOf('<h2>Result, conclusion and limitations</h2>');return(html.slice(0,a)+'<h2>Formula substitutions and worked results</h2><p>The240s guided presentation separates fresh warming/cooling controls. Manual120presentation seconds span300physical reference seconds. Up to12significant digits retain computational precision, not measured accuracy.</p>'+r.trials.map((t,i)=>`<h3>Trial ${i+1}: ${esc(airBoundaryNames[t.boundary])}</h3><ol>${airStudioCalculations(t,t.boundary).map(x=>`<li><b>${esc(x.title)}</b><p>${esc(x.formula)}</p><p>Substitution: ${esc(x.substitution)}</p><p>Result: ${esc(x.result)}</p></li>`).join('')}</ol>`).join('')+html.slice(b)).replace('<meta charset="utf-8">','<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">')}
export function airStudioGuide(t:number){if(!Number.isFinite(t)||t<0||t>240)throw new RangeError('Guide0–240s required');const stage=t<12?0:t<70?1:t<95?2:t<115?3:t<190?4:t<215?5:t<230?6:7;const boundary:AirBoundary=stage===2?'rigid':'piston',timeSeconds=stage===0?0:stage===1?(t-12)/58*120:stage===2||stage===3?120:stage===4?120+(t-115)/75*120:300;const q:AirInputs={...defaultAirInputs,program:'return',timeSeconds,...(stage===5?{targetC:5,program:'constant' as const}:stage===6?{targetC:25,program:'constant' as const}:{})};return{q,boundary,inspect:![0,3,7].includes(stage),stage,caption:['Prepare equal closed-air samples. A frictionless free piston keeps imposed absolute pressure; a rigid cap keeps volume. The gas amount stays fixed.','Warm the same selected air through120physical seconds. Follow the piston and gas thermometer. Gas temperature lags the prescribed jacket; kelvin ratios determine volume.','Inspect the rigid reference at the same120s. Its volume is fixed and absolute pressure rises. The same conductance produces a different time constant because Cv differs from Cp.','Compare both references at120s. The return jacket now switches to its starting temperature; gas temperature and boundary state remain continuous.','Follow the same return preparation through the cooling interval. Heat leaves, piston descends and rigid pressure falls. Negative work is compression; finite cooling does not snap exactly to the start.','Prepare a fresh cold-jacket control at300s. The gas cools below its initial temperature, the free-piston volume contracts, and heat/work/internal-energy changes are signed.','Prepare a fresh equal-temperature control. No temperature difference means no heat flow or boundary change in this reference.','Restore the original return-jacket comparison at300s. Use gas temperature in kelvin, absolute pressure, retained amount and signed energy. CheckPV=nRT andQ−W=ΔU.'][stage]}}
