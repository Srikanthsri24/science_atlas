/** Finite, demand-metered reference burner with an analytic thermal node.
 * This is not a flame-kinetics, real autoignition or fire-suppression predictor. */
export interface CombustionControl { seconds: number; fuelGate: boolean; oxygenGate: boolean; ignitionW: number; coolingWk: number }
export interface CombustionInputs { fuelMmol: number; oxygenMmol: number; initialRiseK: number; history: CombustionControl[] }
export const combustionReference = {
  ambientK: 298.15, bodyJK: .02, thresholdRiseK: 200, passiveWk: .002,
  reactionMolS: .00001, retainedFraction: .1,
  // Selected NIST standard gas formation enthalpies, kJ/mol, at298.15K.
  methaneFormationKJmol: -74.87, carbonDioxideFormationKJmol: -393.51, waterVapourFormationKJmol: -241.826,
  releaseJmol: 802292,
} as const;
export const defaultCombustion: CombustionInputs = { fuelMmol: 2, oxygenMmol: 4, initialRiseK: 0, history: [] };
export const defaultCombustionControl: CombustionControl = { seconds: 0, fuelGate: true, oxygenGate: true, ignitionW: 0, coolingWk: 0 };
export function validateCombustion(raw: unknown): CombustionInputs {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new TypeError('Reference burner preparation required');
  const q = raw as CombustionInputs;
  for (const [key, max] of [['fuelMmol', 2], ['oxygenMmol', 4], ['initialRiseK', 400]] as const) if (typeof q[key] !== 'number' || !Number.isFinite(q[key]) || q[key] < 0 || q[key] > max) throw new RangeError(key);
  if (!Array.isArray(q.history) || q.history.length > 32) throw new RangeError('At most32 chronological controls');
  const history = q.history.map(r => {
    if (!r || typeof r !== 'object' || typeof r.fuelGate !== 'boolean' || typeof r.oxygenGate !== 'boolean') throw new TypeError('Explicit demand gates required');
    for (const [key,max] of [['seconds',120],['ignitionW',2],['coolingWk',.02]] as const) if (typeof r[key] !== 'number' || !Number.isFinite(r[key]) || r[key] < 0 || r[key] > max) throw new RangeError(key);
    return { seconds:r.seconds, fuelGate:r.fuelGate, oxygenGate:r.oxygenGate, ignitionW:r.ignitionW, coolingWk:r.coolingWk };
  });
  if (history.reduce((a,r) => a+r.seconds,0) > 600) throw new RangeError('Reference history limited to600seconds');
  return { fuelMmol:q.fuelMmol, oxygenMmol:q.oxygenMmol, initialRiseK:q.initialRiseK, history };
}
/** Commit a new chronological interval without rewriting earlier exposure.
 * Adjacent equal controls can merge; zero-duration pending controls can be replaced. */
export function appendCombustionControl(raw: unknown, next: CombustionControl): CombustionInputs {
  const q=validateCombustion(raw),checked=validateCombustion({...q,history:[next]}).history[0],last=q.history.at(-1);
  const equal=last&&last.fuelGate===checked.fuelGate&&last.oxygenGate===checked.oxygenGate&&last.ignitionW===checked.ignitionW&&last.coolingWk===checked.coolingWk;
  const history=last?.seconds===0?[...q.history.slice(0,-1),checked]:equal&&last.seconds+checked.seconds<=120?[...q.history.slice(0,-1),{...checked,seconds:last.seconds+checked.seconds}]:[...q.history,checked];
  return validateCombustion({...q,history});
}
/** Remaining capacity for one live interval, including a partly used32nd row. */
export function combustionManualWindow(raw:unknown,next:CombustionControl){
  const q=validateCombustion(raw),control=validateCombustion({...q,history:[{...next,seconds:0}]}).history[0],last=q.history.at(-1);
  const elapsed=q.history.reduce((a,r)=>a+r.seconds,0),same=last&&last.fuelGate===control.fuelGate&&last.oxygenGate===control.oxygenGate&&last.ignitionW===control.ignitionW&&last.coolingWk===control.coolingWk;
  const room=q.history.length<32||last?.seconds===0?120:last&&same?120-last.seconds:0;
  return {elapsedS:elapsed,seconds:Math.max(0,Math.min(120,600-elapsed,room))};
}
/** Positive analytic integral: x - (1-exp(-x)), without tiny-x cancellation. */
export function combustionLossKernel(x: number) {
  if (!Number.isFinite(x) || x < 0) throw new RangeError('Nonnegative finite decay time required');
  return x < .0001 ? x*x*(.5+x*(-1/6+x*(1/24+x*(-1/120+x/720)))) : x+Math.expm1(-x);
}
export interface CombustionInterval {
  segment: number; startS: number; endS: number; durationS: number; burning: boolean; reactionMol: number;
  initialBodyJ: number; finalBodyJ: number; ignitionJ: number; chemicalJ: number; retainedJ: number; exportedJ: number; lossJ: number;
  fuelRemainingMol: number; oxygenRemainingMol: number; event: 'segment end'|'thermal ignition'|'thermal extinction'|'stock exhausted';
}
export function combustionState(raw: unknown) {
  const q = validateCombustion(raw), k = combustionReference, thresholdJ=k.bodyJK*k.thresholdRiseK;
  const initialFuelMol=q.fuelMmol/1000,initialOxygenMol=q.oxygenMmol/1000,initialBodyJ=k.bodyJK*q.initialRiseK;
  let fuel=initialFuelMol,oxygen=initialOxygenMol,body=initialBodyJ,time=0,burned=0,ignition=0,chemical=0,retained=0,exported=0,loss=0;
  const intervals:CombustionInterval[]=[];
  const eligibility=(r:CombustionControl) => r.fuelGate&&r.oxygenGate&&fuel>0&&oxygen>0;
  const isBurning=(r:CombustionControl) => eligibility(r)&&(body>thresholdJ||(body===thresholdJ&&r.ignitionW+k.retainedFraction*k.releaseJmol*k.reactionMolS >= (k.passiveWk+r.coolingWk)/k.bodyJK*thresholdJ));
  q.history.forEach((r,segment) => {
    let remaining=r.seconds,iterations=0;
    while (remaining>0) {
      if (++iterations>12) throw new Error('Reference event solver did not advance');
      const burning=isBurning(r),rate=burning?k.reactionMolS:0,decay=(k.passiveWk+r.coolingWk)/k.bodyJK;
      const power=r.ignitionW+k.retainedFraction*k.releaseJmol*rate,equilibriumJ=power/decay;
      let dt=remaining,event:CombustionInterval['event']='segment end';
      const exhaustion=burning?Math.min(fuel/rate,oxygen/(2*rate)):Infinity;
      if (exhaustion<=dt) {dt=exhaustion;event='stock exhausted';}
      if (burning&&equilibriumJ<thresholdJ&&body>thresholdJ) {
        const crossing=Math.log1p((body-thresholdJ)/(thresholdJ-equilibriumJ))/decay;
        if(crossing<dt){dt=crossing;event='thermal extinction';}
      } else if (!burning&&eligibility(r)&&body<thresholdJ&&equilibriumJ>thresholdJ) {
        const crossing=Math.log1p((thresholdJ-body)/(equilibriumJ-thresholdJ))/decay;
        if(crossing<dt){dt=crossing;event='thermal ignition';}
      }
      if (!(dt>0)) throw new Error('Nonpositive reference event interval');
      const initial=body,x=decay*dt,oneMinusExp=-Math.expm1(-x);
      body=initial*Math.exp(-x)+equilibriumJ*oneMinusExp;
      const lost=initial*oneMinusExp+equilibriumJ*combustionLossKernel(x);
      if(event==='thermal ignition'||event==='thermal extinction')body=thresholdJ;
      const capacity=Math.min(fuel,oxygen/2),reacted=event==='stock exhausted'?capacity:Math.min(capacity,rate*dt);
      fuel=reacted===fuel?0:fuel-reacted;oxygen=2*reacted===oxygen?0:oxygen-2*reacted;
      const released=reacted*k.releaseJmol,kept=released*k.retainedFraction,unretained=released*(1-k.retainedFraction),spark=r.ignitionW*dt;
      intervals.push({segment,startS:time,endS:time+dt,durationS:dt,burning,reactionMol:reacted,initialBodyJ:initial,finalBodyJ:body,ignitionJ:spark,chemicalJ:released,retainedJ:kept,exportedJ:unretained,lossJ:lost,fuelRemainingMol:fuel,oxygenRemainingMol:oxygen,event});
      time+=dt;remaining=dt===remaining?0:remaining-dt;burned+=reacted;ignition+=spark;chemical+=released;retained+=kept;exported+=unretained;loss+=lost;
    }
  });
  const current=q.history.at(-1)||defaultCombustionControl,burning=isBurning(current),carbonDioxideMol=burned,waterVapourMol=2*burned;
  return {inputs:q,initialFuelMol,initialOxygenMol,initialBodyJ,thresholdJ,elapsedS:time,bodyJ:body,bodyK:k.ambientK+body/k.bodyJK,fuelRemainingMol:fuel,oxygenRemainingMol:oxygen,burnedMol:burned,carbonDioxideMol,waterVapourMol,
    carbonInitialMol:initialFuelMol,carbonFinalMol:fuel+carbonDioxideMol,hydrogenInitialMol:4*initialFuelMol,hydrogenFinalMol:4*fuel+2*waterVapourMol,oxygenInitialMol:2*initialOxygenMol,oxygenFinalMol:2*oxygen+2*carbonDioxideMol+waterVapourMol,
    ignitionJ:ignition,chemicalJ:chemical,retainedJ:retained,exportedJ:exported,lossJ:loss,energyInputJ:initialBodyJ+ignition+chemical,energyAccountedJ:body+loss+exported,energyResidualJ:initialBodyJ+ignition+chemical-body-loss-exported,
    burning,reactionMolS:burning?k.reactionMolS:0,referencePowerW:burning?k.releaseJmol*k.reactionMolS:0,intervals,
    scope:'Selected CH4 + 2O2 → CO2 + 2H2O(g) complete-channel bookkeeping. Demand-metered access gates consume only reacting stocks; no feed-line hold-up, unreacted leakage or closed-chamber pressure. Prescribed hot-state rate and illustrative thermal node, threshold, retention and cooling coefficients are not real methane autoignition, flame temperature, kinetics or firefighting calibration. Standard298.15K gas-reference reaction enthalpy; fixed heat split, no gas heat-capacity/equilibrium/radiation/CO/soot/NOx solver. Initial ignition is distinct from retained combustion heat.'};
}
export function combustionGuide(seconds:number,raw:CombustionInputs=defaultCombustion) {
  if(!Number.isFinite(seconds)||seconds<0||seconds>180)throw new RangeError('Guide time0–180seconds');
  const q=validateCombustion(raw),schedule:[number,number,boolean,boolean,number,number][]=[
    [20,40,true,true,1,0],[40,70,true,true,0,0],[70,90,false,true,0,0],[90,110,true,true,1,0],[110,130,true,false,0,0],[130,150,true,true,1,0],[150,170,true,true,0,.02],
  ];
  const history=schedule.filter(([start])=>seconds>start).map(([start,end,fuelGate,oxygenGate,ignitionW,coolingWk])=>({seconds:Math.min(seconds,end)-start,fuelGate,oxygenGate,ignitionW,coolingWk}));
  return {inputs:{...q,history},recordable:seconds>=170,caption:seconds<20?'Predict how fuel, oxidizer and sufficient retained heat affect the selected reference burner.':seconds<40?'Apply the igniter. Follow node heating until the stated illustrative threshold enables the selected reaction channel.':seconds<70?'Switch the igniter off. Retained combustion heat can sustain the hot state; removing an igniter is not automatically removing combustion heat.':seconds<90?'Close fuel access. Reaction stops while the thermal node cools; remaining fuel stays in its reservoir.':seconds<110?'Restore fuel access and reheat the reference node. Every new interval retains the earlier stock and energy history.':seconds<130?'Close oxygen access. No selected reaction proceeds without both stocks, even while the node remains hot.':seconds<150?'Restore oxygen and the igniter. Compare this restart with the earlier fuel-access restart.':seconds<170?'Remove the igniter and increase heat loss. Watch the node cross its threshold and the reaction extinguish.':'Record stocks, products, ignition energy, retained energy and exported/lost energy. State the selected-channel and thermal-reference limitations.'};
}
