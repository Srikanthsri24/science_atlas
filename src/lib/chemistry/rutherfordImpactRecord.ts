import{rutherfordImpactState,validateRutherfordInputs,type RutherfordInputs}from'./rutherfordImpact';
export interface RutherfordTrial extends RutherfordInputs{note:string}
export interface RutherfordRecord{version:1;plan:string;conclusion:string;trials:RutherfordTrial[]}
export interface RutherfordWorking{group:string;key:string;formula:string;substitution:string;result:number|null;unit:string;status:'value'|'pending'}
export interface RutherfordTable{title:string;headers:string[];rows:(string|number)[][]}
export const rutherfordDisplay=(x:string|number)=>typeof x==='number'?Number(x.toPrecision(10)).toString():x;
const f=(x:number)=>Number(x.toPrecision(15)).toString();
export const rutherfordProcedure=[
 'Record asymptotic incident energy and signed impact parameter. The target is an immovable +79 point centre and the projectile has charge +2e. This is an ideal reference model, not an operated radioactive experiment.',
 'Draw the incoming undeflected asymptote. Its perpendicular offset from the target is b. Do not replace b with the finite entry height or the minimum projectile–target distance.',
 'Convert MeV to joules and femtometres to metres. Use the declared central constants to calculate the Coulomb coupling, asymptotic speed and orbit length scale.',
 'Predict the closest approach and asymptotic deflection before running. Keep these predictions separate from released trajectory observations. A finite detector exit direction is a different quantity.',
 'Start the pulse and follow actual physical-time motion. The finite entry speed is lower than the speed at infinity because some kinetic energy has become Coulomb potential energy.',
 'Pause at matched stages for positive, zero and negative impact parameters. Record position, speed, radial repulsive force, kinetic energy, potential energy and angular momentum. Pending events stay pending.',
 'At the closest-approach stage, compare the released minimum separation with the prediction. A head-on trajectory stops momentarily at finite separation, then reverses; it does not cross the point centre.',
 'After detection, retain the last ideal orbit state immediately before boundary absorption. Its speed and Coulomb force are pre-absorption reference values, not continued motion of the absorbed marker. Record the released finite exit direction separately from asymptotic deflection.',
 'Compare K + U with incident E and signed angular momentum with −m b v∞. Vary one control at a time, then conclude using the assigned parameters, observed stages, units and fixed-centre limitations. Tiny conservation residuals reflect numerical rounding, not measured experimental errors.',
];
export function emptyRutherfordRecord():RutherfordRecord{return{version:1,plan:'Compare signed impact parameters at the same asymptotic energy. Predict closest approach and deflection, then record released path states and check energy and angular momentum.',conclusion:'',trials:[]}}
function writing(x:unknown){if(typeof x!=='string'||x.length>4000)throw new RangeError('Writing must contain at most4000characters');return x}
export function validateRutherfordRecord(raw:RutherfordRecord):RutherfordRecord{if(!raw||typeof raw!=='object'||raw.version!==1||!Array.isArray(raw.trials)||raw.trials.length>30)throw new RangeError('Supported Rutherford notebook required');return{version:1,plan:writing(raw.plan),conclusion:writing(raw.conclusion),trials:Array.from(raw.trials).map(t=>({...validateRutherfordInputs(t),note:writing(t.note)}))}}
export function appendRutherfordTrial(raw:RutherfordRecord,q:RutherfordInputs,note=''){const r=validateRutherfordRecord(raw);if(r.trials.length>=30)throw new RangeError('Notebook contains30observations');return{...r,trials:[...r.trials,{...validateRutherfordInputs(q),note:writing(note)}]}}
export function rutherfordCalculations(q:RutherfordInputs):RutherfordWorking[]{
 const s=rutherfordImpactState(q),c=s.constants,out:RutherfordWorking[]=[],b=q.impactFm*1e-15,force=Math.hypot(...s.forceN);
 const put=(group:string,key:string,formula:string,substitution:string,result:number|null,unit:string)=>out.push({group,key,formula,substitution,result,unit,status:result===null?'pending':'value'});
 const predicted=(key:string,formula:string,substitution:string,result:number,unit:string)=>put('Predictions and constants',key,formula,substitution,result,unit);
 const observed=(key:string,formula:string,substitution:string,result:number,unit:string)=>put('Released ideal path state',key,formula,s.launched?substitution:'Wait for the projectile to enter the displayed physical interval',s.launched?result:null,unit);
 predicted('Incident energy','E = E(MeV) × 1000000 × e',`${f(q.energyMeV)} × 1000000 × ${f(c.elementaryChargeC)}`,s.energyJ,'J');
 predicted('Signed impact parameter','b(m) = b(fm) × 1e−15',`${f(q.impactFm)} × 1e-15`,b,'m');
 predicted('Alpha mass','m = Aα mu',`${f(c.alphaMassU)} × ${f(c.atomicMassKg)} kg`,s.massKg,'kg');
 predicted('Coulomb constant','k = 1/(4πε0)',`1 / (4 × π × ${f(c.epsilon0Fm)} F m⁻¹)`,s.coulombConstant,'N m² C⁻²');
 predicted('Coulomb coupling','κ = k z Z e²',`${f(s.coulombConstant)} × ${c.projectileZ} × ${c.targetZ} × (${f(c.elementaryChargeC)})²`,s.couplingJm,'J m');
 predicted('Asymptotic speed','v∞ = √(2E/m)',`√(2 × ${f(s.energyJ)} J / ${f(s.massKg)} kg)`,s.vInfinityMS,'m s⁻¹');
 predicted('Orbit length scale','a = κ/(2E)',`${f(s.couplingJm)} J m / (2 × ${f(s.energyJ)} J)`,s.aM,'m');
 predicted('Signed scaled impact','β = b/a',`${f(b)} m / ${f(s.aM)} m`,s.beta,'1');
 predicted('Hyperbolic eccentricity','eh = √(1 + β²)',`√(1 + (${f(s.beta)})²)`,s.eccentricity,'1');
 predicted('Predicted closest approach','rmin = a(1 + eh)',`${f(s.aM)} m × (1 + ${f(s.eccentricity)})`,s.closestApproachM,'m');
 predicted('Asymptotic deflection','θ∞ = sign(b) × 2 atan2(a, |b|), or 180° for b = 0',b===0?'Head-on: 180°':`${Math.sign(b)} × 2 × atan2(${f(s.aM)}, ${f(Math.abs(b))}) × 180 / π`,s.asymptoticAngleDeg,'°');
 predicted('Finite entry speed','ventry = √(vx(entry)² + vy(entry)²)',`√((${f(s.entryVelocityMS[0])})² + (${f(s.entryVelocityMS[1])})²)`,Math.hypot(...s.entryVelocityMS),'m s⁻¹');
 predicted('Displayed physical interval','Δt = 2(a/v∞)(eh sinh Hmax + Hmax)',`2 × (${f(s.aM)} / ${f(s.vInfinityMS)}) × (${f(s.eccentricity)} × sinh(${f(s.hMax)}) + ${f(s.hMax)})`,s.totalFlightSeconds,'s');
 observed('Physical model clock','t = displayed fraction × Δt',`${f(s.flightFraction)} × ${f(s.totalFlightSeconds)} s`,s.physicalElapsedSeconds,'s');
 observed('Horizontal position','x(fm) = x(m)/1e−15',`${f(s.positionM[0])} m / 1e-15`,s.positionM[0]/1e-15,'fm');
 observed('Vertical position','y(fm) = y(m)/1e−15',`${f(s.positionM[1])} m / 1e-15`,s.positionM[1]/1e-15,'fm');
 observed('Instantaneous separation','r = √(x² + y²)',`√((${f(s.positionM[0])})² + (${f(s.positionM[1])})²)`,s.radiusM,'m');
 observed('Ideal path speed','v = √(vx² + vy²)',`√((${f(s.velocityMS[0])})² + (${f(s.velocityMS[1])})²)`,s.speedMS,'m s⁻¹');
 observed('Radial Coulomb force magnitude','|F| = κ/r²',`${f(s.couplingJm)} J m / (${f(s.radiusM)} m)²`,force,'N');
 observed('Kinetic energy','K = mv²/2',`${f(s.massKg)} kg × (${f(s.speedMS)} m s⁻¹)² / 2`,s.kineticEnergyJ,'J');
 observed('Potential energy','U = κ/r',`${f(s.couplingJm)} J m / ${f(s.radiusM)} m`,s.potentialEnergyJ,'J');
 observed('Total energy','Etot = K + U',`${f(s.kineticEnergyJ)} J + ${f(s.potentialEnergyJ)} J`,s.totalEnergyJ,'J');
 observed('Energy residual','ΔE = K + U − E',`${f(s.kineticEnergyJ)} J + ${f(s.potentialEnergyJ)} J − ${f(s.energyJ)} J`,s.energyResidualJ,'J');
 observed('Signed angular momentum','Lz = m(x vy − y vx)',`${f(s.massKg)} × (${f(s.positionM[0])} × ${f(s.velocityMS[1])} − ${f(s.positionM[1])} × ${f(s.velocityMS[0])})`,s.angularMomentumKgM2S,'kg m² s⁻¹');
 predicted('Expected angular momentum','Lz(expected) = −m b v∞',`−${f(s.massKg)} kg × ${f(b)} m × ${f(s.vInfinityMS)} m s⁻¹`,s.expectedAngularMomentumKgM2S,'kg m² s⁻¹');
 put('Released events','Observed closest approach','rmin(released) = minimum separation after passage',s.releasedClosestApproachM===null?'Wait until the closest-approach event':`${f(s.releasedClosestApproachM)} m / 1e-15`,s.releasedClosestApproachM===null?null:s.releasedClosestApproachM/1e-15,'fm');
 put('Released events','Finite exit direction','θexit = atan2(vy(exit), vx(exit))',s.detected?`atan2(${f(s.exitVelocityMS[1])}, ${f(s.exitVelocityMS[0])}) × 180 / π`:'Wait for detection at the finite boundary',s.releasedExitAngleDeg,'°');
 put('Population account','Projectile count','N = at source + in flight + detected',`${s.sourceCount} + ${s.inFlightCount} + ${s.detectedCount}`,1,'projectile count');
 return out;
}
export function rutherfordTables(raw:RutherfordRecord):RutherfordTable[]{
 const r=validateRutherfordRecord(raw),tables:RutherfordTable[]=[
  {title:'Assigned conditions and released events',headers:['Trial','E∞ /MeV','Signed b /fm','Teaching time /s','At source','In flight','Detected','Closest approach /fm','Finite exit /°','Note'],rows:[]},
  {title:'Predicted reference quantities',headers:['Trial','v∞ /m s⁻¹','Finite entry speed /m s⁻¹','a /fm','Eccentricity /1','Predicted closest /fm','Asymptotic deflection /°','Physical interval /s'],rows:[]},
  {title:'Released ideal path state (exit holds pre-absorption)',headers:['Trial','Physical clock /s','x /fm','y /fm','Separation /fm','Speed /m s⁻¹','Radial force /N','State'],rows:[]},
  {title:'Released ideal energy and angular-momentum accounts',headers:['Trial','K /J','U /J','K + U /J','Incident E /J','Energy residual /J','Lz /kg m² s⁻¹','Expected Lz /kg m² s⁻¹'],rows:[]},
 ];
 r.trials.forEach((q,i)=>{const s=rutherfordImpactState(q),n=i+1,release=(value:number)=>s.launched?value:'Pending launch';
  tables[0].rows.push([n,q.energyMeV,q.impactFm,q.seconds,s.sourceCount,s.inFlightCount,s.detectedCount,s.releasedClosestApproachM===null?'Pending passage':s.releasedClosestApproachM/1e-15,s.releasedExitAngleDeg??'Pending detection',q.note]);
  tables[1].rows.push([n,s.vInfinityMS,Math.hypot(...s.entryVelocityMS),s.aM/1e-15,s.eccentricity,s.closestApproachM/1e-15,s.asymptoticAngleDeg,s.totalFlightSeconds]);
  tables[2].rows.push([n,release(s.physicalElapsedSeconds),release(s.positionM[0]/1e-15),release(s.positionM[1]/1e-15),release(s.radiusM/1e-15),release(s.speedMS),release(Math.hypot(...s.forceN)),s.detected?'Last pre-absorption state':s.inFlight?'In flight':'Pending launch']);
  tables[3].rows.push([n,release(s.kineticEnergyJ),release(s.potentialEnergyJ),release(s.totalEnergyJ),s.energyJ,release(s.energyResidualJ),release(s.angularMomentumKgM2S),s.expectedAngularMomentumKgM2S]);
 });return tables;
}
const esc=(x:unknown)=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function rutherfordReport(raw:RutherfordRecord){const r=validateRutherfordRecord(raw);return`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CL-0154 · Rutherford impact-parameter practical</title><style>body{font:15px/1.7 system-ui;color:#172238;margin:32px}section{overflow:auto;margin:24px 0}table{border-collapse:collapse;font-size:12px}td,th{border:1px solid #bac9d9;padding:8px;text-align:left}article{break-inside:avoid}code{display:block;overflow-wrap:anywhere;background:#f1f5fa;padding:10px}@media print{body{margin:12px}section{overflow:visible}table{font-size:9px}article{font-size:11px}}</style><h1>Rutherford scattering at different impact parameters</h1><p>Science Atlas 360° · VisionariesAI Labs Private Limited · CL-0154</p><h2>Aim and apparatus</h2><p>Use a virtual alpha source, an ideal fixed +79 point centre, trajectory magnifier and boundary detector to compare impact parameter, closest approach, deflection and conservation. This is a mathematical reference investigation; no radioactive experiment is operated.</p><h2>Prediction and plan</h2><p>${esc(r.plan)}</p><h2>Principle</h2><p>For repulsive Coulomb motion, κ = zZe²/(4πε0), a = κ/(2E), rmin = a(1 + √(1 + (b/a)²)). The asymptotic deflection has magnitude 2 atan2(a, |b|), with head-on reversal at 180°. Finite boundary direction and asymptotic deflection are distinct quantities; both can be 180° in a head-on encounter. K + U = E and Lz = −m b v∞ in this fixed-centre model.</p><h2>Procedure and recording instructions</h2><ol>${rutherfordProcedure.map(x=>`<li>${esc(x)}</li>`).join('')}</ol><h2>Observations</h2><p>Predictions remain separate from released events. After detection, path-state values refer to the instant just before absorption. They do not describe a stopped marker continuing to move. Record the units and both clocks.</p>${rutherfordTables(r).map(t=>`<section><h3>${esc(t.title)}</h3><table><thead><tr>${t.headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(row=>`<tr>${row.map(x=>`<td${typeof x==='number'?` data-value="${x}"`:''}>${esc(rutherfordDisplay(x))}</td>`).join('')}</tr>`).join('')}</tbody></table></section>`).join('')}<h2>Formula substitution and worked calculations</h2>${r.trials.map((q,i)=>`<section><h3>Trial ${i+1}</h3>${rutherfordCalculations(q).map(w=>`<article><h4>${esc(w.group)}: ${esc(w.key)}</h4><p>${esc(w.formula)}</p><code data-result="${w.result??w.status}" data-status="${w.status}" data-unit="${esc(w.unit)}">${esc(w.substitution)} = ${w.result===null?'Pending release ('+esc(w.unit)+')':esc(rutherfordDisplay(w.result))+' '+esc(w.unit)}</code></article>`).join('')}</section>`).join('')}<h2>Result and conclusion</h2><p>${esc(r.conclusion)}</p><p>State the assigned b and E, released events, units and conservation results. Explain the head-on and mirrored comparisons. Keep finite exit observations distinct from asymptotic predictions and acknowledge the fixed-target approximation.</p><h2>Assumptions and limitations</h2><p>${esc(rutherfordImpactState().scope)}</p><script type="application/json" id="rutherford-impact-inputs">${JSON.stringify(r).replace(/</g,'\\u003c')}</script></html>`}
