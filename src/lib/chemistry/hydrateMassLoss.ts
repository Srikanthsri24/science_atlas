import {decimalRatio as R,ratioAdd as add,ratioSubtract as sub,ratioMultiply as mul,ratioDivide as div,ratioNumber as number,ratioCompare as cmp,type StoichiometricRational as Q} from './stoichiometricRational';

export const hydrateReferences={
 copper:{name:'Copper(II) sulfate pentahydrate',saltFormula:'CuSO4',hydrateFormula:'CuSO4·5H2O',saltMolarGmol:159.602,waterCount:5,color:'#4cbbef'},
 magnesium:{name:'Magnesium sulfate heptahydrate',saltFormula:'MgSO4',hydrateFormula:'MgSO4·7H2O',saltMolarGmol:120.361,waterCount:7,color:'#e8e5dd'},
 zinc:{name:'Zinc sulfate heptahydrate',saltFormula:'ZnSO4',hydrateFormula:'ZnSO4·7H2O',saltMolarGmol:161.436,waterCount:7,color:'#dfe8ef'},
} as const;
export type HydrateReference=keyof typeof hydrateReferences;
export type HydrateScenario='complete'|'insufficient'|'spillage'|'rewetting';
export interface HydrateInputs{reference:HydrateReference;sampleG:number;crucibleG:number;gridG:.001|.01|.1;scenario:HydrateScenario;seconds:number}
export const defaultHydrateInputs:HydrateInputs={reference:'copper',sampleG:2.5,crucibleG:25,gridG:.001,scenario:'complete',seconds:0};
export const hydrateWaterMolarGmol=18.015;
export const hydrateScenarioLabels:Record<HydrateScenario,string>={complete:'Complete prescribed drying',insufficient:'Incomplete drying with a plateau',spillage:'Salt loss during heating',rewetting:'Moisture returns during cooling'};
export function validateHydrateInputs(q:HydrateInputs){
 if(!q||typeof q!=='object'||Array.isArray(q)||!Object.hasOwn(hydrateReferences,q.reference)||!Object.hasOwn(hydrateScenarioLabels,q.scenario))throw new RangeError('Supported hydrate reference and scenario required');
 for(const [key,min,max]of[['sampleG',.01,10],['crucibleG',10,80],['seconds',0,240]]as const)if(typeof q[key]!=='number'||!Number.isFinite(q[key])||q[key]<min||q[key]>max)throw new RangeError('Invalid '+key);
 if(![.001,.01,.1].includes(q.gridG)||typeof q.gridG!=='number')throw new RangeError('Supported mass grid required');
 return{...q};
}
const zero=R(0),one=R(1),waterTargets=['0.3','0.05','0','0'],insufficientTargets=['0.7','0.45','0.35','0.35'];
function decimal(text:string){return R(Number(text))}
function roundMass(x:Q,grid:Q){const n=div(x,grid);return mul({n:(2n*n.n+n.d)/(2n*n.d),d:1n},grid)}
function target(q:HydrateInputs,i:number,W:Q,S:Q){return{water:mul(W,decimal((q.scenario==='insufficient'?insufficientTargets:waterTargets)[i])),salt:mul(S,R(q.scenario==='spillage'?[.98,.96,.94,.94][i]:1))}}
export interface HydrateCycleReading{cycle:number;releasedAtSeconds:number;grossG:number;netResidueG:number;apparentWaterLossG:number;successiveChangeG:number|null;constantMassCriterion:boolean|null;referenceWaterRemainingG:number;referenceSaltSpilledG:number;referenceReabsorbedG:number}
/** Prescribed teaching trajectories, not dehydration kinetics or balance calibration. */
export function hydrateMassLossState(raw:HydrateInputs=defaultHydrateInputs){
 const q=validateHydrateInputs(raw),ref=hydrateReferences[q.reference],Mw=R(hydrateWaterMolarGmol),Ms=R(ref.saltMolarGmol),Mhydrate=add(Ms,mul(R(ref.waterCount),Mw)),m0=R(q.sampleG),tare=R(q.crucibleG),grid=R(q.gridG);
 const salt0=div(mul(m0,Ms),Mhydrate),water0=sub(m0,salt0),tareRead=roundMass(tare,grid),initialGross=add(tare,m0),initialRead=roundMass(initialGross,grid),readings:HydrateCycleReading[]=[];
 let salt=salt0,water=water0,vapor=zero,spilled=zero,reabsorbed=zero,previousRead:Q|null=null;
 let station:'balance'|'heating'|'cooling'|'analysis'='balance',phase='Weigh the dry crucible and lid',currentCycle=0,heatProgress=0,coolProgress=0;
 if(q.seconds>=10)phase='Add the assigned hydrate and record the loaded mass';
 for(let i=0;i<4;i++){
  const start=20+i*45,local=q.seconds-start,t=target(q,i,water0,salt0);
  if(local<0)break;
  currentCycle=i+1;heatProgress=Math.min(1,Math.max(0,(local-3)/17));coolProgress=Math.min(1,Math.max(0,(local-20)/20));
  const h=R(heatProgress),c=R(coolProgress),waterReleased=mul(sub(water,t.water),h),saltLost=mul(sub(salt,t.salt),h),airGain=q.scenario==='rewetting'?mul(mul(water0,R(.1)),c):zero;
  water=add(sub(water,waterReleased),airGain);salt=sub(salt,saltLost);vapor=add(vapor,waterReleased);spilled=add(spilled,saltLost);reabsorbed=add(reabsorbed,airGain);
  if(local<20){station='heating';phase=local<3?`Cycle ${i+1}: transfer to the heating support`:`Cycle ${i+1}: prescribed heating and mass loss`;break}
  if(local<40){station='cooling';phase=`Cycle ${i+1}: cool before weighing`;break}
  const gross=add(tare,add(salt,water)),reading=roundMass(gross,grid),delta=previousRead===null?null:sub(previousRead,reading),absDelta=delta===null?null:delta.n<0n?{n:-delta.n,d:delta.d}:delta;
  readings.push({cycle:i+1,releasedAtSeconds:start+40,grossG:number(reading),netResidueG:number(sub(reading,tareRead)),apparentWaterLossG:number(sub(initialRead,reading)),successiveChangeG:delta===null?null:number(delta),constantMassCriterion:absDelta===null?null:cmp(absDelta,grid)<=0,referenceWaterRemainingG:number(water),referenceSaltSpilledG:number(spilled),referenceReabsorbedG:number(reabsorbed)});
  previousRead=reading;station='balance';phase=`Cycle ${i+1}: record the cooled gross mass`;
 }
 if(q.seconds>=200){station='analysis';phase='Compare observations, calculate the apparent ratio and evaluate assumptions'}
 const last=readings.at(-1),net=last?sub(R(last.grossG),tareRead):null,loss=last?sub(initialRead,R(last.grossG)):null;
 const saltAmount=net&&cmp(net,zero)>0?div(net,Ms):null,waterAmount=loss&&cmp(loss,zero)>=0?div(loss,Mw):null,ratio=saltAmount&&waterAmount?div(waterAmount,saltAmount):null;
 const gross=add(tare,add(salt,water)),dry=cmp(water,zero)===0,clean=cmp(spilled,zero)===0&&cmp(reabsorbed,zero)===0;
 const initialReleased=q.seconds>=15,latest=initialReleased?last??null:null,latestDry=last?last.referenceWaterRemainingG===0:null,latestClean=last?last.referenceSaltSpilledG===0&&last.referenceReabsorbedG===0:null;
 return{inputs:q,reference:ref,waterMolarGmol:hydrateWaterMolarGmol,hydrateMolarGmol:number(Mhydrate),referenceSaltG:number(salt0),referenceWaterG:number(water0),saltRemainingG:number(salt),waterRemainingG:number(water),waterVaporReleasedG:number(vapor),saltSpilledG:number(spilled),waterReabsorbedG:number(reabsorbed),grossReferenceG:number(gross),massBudgetResidualG:number(sub(add(add(salt,water),add(vapor,spilled)),add(m0,reabsorbed))),
  tareRevealed:q.seconds>=5,initialRevealed:initialReleased,tareReadG:q.seconds>=5?number(tareRead):null,initialGrossReadG:initialReleased?number(initialRead):null,initialNetReadG:initialReleased?number(sub(initialRead,tareRead)):null,
  readings,latest,apparentSaltAmountMol:latest&&saltAmount?number(saltAmount):null,apparentWaterAmountMol:latest&&waterAmount?number(waterAmount):null,apparentHydrationRatio:latest&&ratio?number(ratio):null,
  referenceDry:dry,referenceClean:clean,latestReferenceDry:latestDry,latestReferenceClean:latestClean,referenceFormulaAssumptionsSatisfied:latestDry===true&&latestClean===true,constantMassCriterion:last?.constantMassCriterion??null,
  conclusionStatus:!last?'await_cooled_reading':!net||cmp(net,zero)<=0?'unresolved_residue':loss&&cmp(loss,zero)<0?'negative_apparent_loss':!latestDry||!latestClean?'assumptions_not_satisfied':readings.length<2?'repeat_weighing_required':last.constantMassCriterion?'consistent_with_assigned_reference':'continue_comparison',
  station,phase,currentCycle,heatProgress,coolProgress,loadingProgress:Math.min(1,Math.max(0,(q.seconds-10)/5)),currentBalanceReadG:station==='balance'?(q.seconds<10?(q.seconds>=5?number(tareRead):null):q.seconds<15?null:last?.grossG??number(initialRead)):null,
  scope:'Pure assigned hydrate references and conventional molar contributions. Water and salt inventories follow explicit prescribed cycle fractions, not measured thermal kinetics or certified dehydration pathways. Only cooled weighing stages release sample readings. A stable rounded mass is an observation criterion, not proof of complete drying or correct chemical identity. Spillage and reabsorption break the assumption that all lost mass is water and all remaining mass is anhydrous salt. The apparent molar ratio uses rounded gross masses and declared salt identity; it is not forced to an integer formula. Marker counts, material fill and timing are illustrative, not calibrated particle, volume or temperature predictions. Editorial class placement awaits official mapping.'};
}
