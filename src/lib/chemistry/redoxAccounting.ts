/** CL-0172: original selected-net-reaction bookkeeping model.
 * Teaching delivery/extent and product collection are prescribed; no thermal,
 * equilibrium, rate, phase-equilibrium or external-current solver is implied.
 */
export const redoxAtomicMasses={Cu:63.546,Fe:55.845,O:15.999,H:1.008,C:12.011,N:14.007}as const;
export type RedoxAtom=keyof typeof redoxAtomicMasses;
export const redoxSpecies={
 CuO:{Cu:1,O:1},Fe2O3:{Fe:2,O:3},Cu:{Cu:1},Fe:{Fe:1},
 H2:{H:2},H2O:{H:2,O:1},CO:{C:1,O:1},CO2:{C:1,O:2},N2:{N:2},
}as const;
export type RedoxSpecies=keyof typeof redoxSpecies;
export const redoxMolarMass=(id:RedoxSpecies)=>Object.entries(redoxSpecies[id]).reduce((sum,[atom,count])=>sum+redoxAtomicMasses[atom as RedoxAtom]*count,0);
export const redoxReference={gasConstantJMolK:8.31446261815324,temperatureK:298.15,pressurePa:100000,faradayCMol:96485.33212331001}as const;
export const redoxChannels={
 'copper-hydrogen':{oxide:'CuO',gas:'H2',metal:'Cu',product:'H2O',a:1,b:1,c:1,d:1,electrons:2,metalBefore:2,donor:'H',donorAtoms:2,donorBefore:0,donorAfter:1,equation:'CuO(s) + H₂(g) → Cu(s) + H₂O',oxidizingAgent:'CuO',reducingAgent:'H₂'},
 'iron-carbon-monoxide':{oxide:'Fe2O3',gas:'CO',metal:'Fe',product:'CO2',a:1,b:3,c:2,d:3,electrons:6,metalBefore:3,donor:'C',donorAtoms:1,donorBefore:2,donorAfter:4,equation:'Fe₂O₃(s) + 3CO(g) → 2Fe(s) + 3CO₂(g)',oxidizingAgent:'Fe₂O₃',reducingAgent:'CO'},
 'copper-nitrogen':{oxide:'CuO',gas:'N2',metal:'Cu',product:null,a:0,b:0,c:0,d:0,electrons:0,metalBefore:2,donor:'N',donorAtoms:2,donorBefore:0,donorAfter:0,equation:'CuO(s) + N₂(g): no selected net conversion',oxidizingAgent:null,reducingAgent:null},
}as const;
export type RedoxChannel=keyof typeof redoxChannels;
export interface RedoxInputs{channel:RedoxChannel;oxideG:number;gasMol:number;completion:number;collection:number;enabled:boolean;seconds:number}
export const defaultRedox:RedoxInputs={channel:'copper-hydrogen',oxideG:.5,gasMol:.01,completion:1,collection:.8,enabled:true,seconds:0};
export function validateRedox(raw:RedoxInputs):RedoxInputs{
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||!Object.hasOwn(redoxChannels,raw.channel))throw new RangeError('Invalid redox channel');
 const limits={oxideG:[0,2],gasMol:[0,.05],completion:[0,1],collection:[0,1],seconds:[0,240]}as const;
 const result={channel:raw.channel,enabled:raw.enabled}as RedoxInputs;
 if(typeof raw.enabled!=='boolean')throw new RangeError('Invalid conversion control');
 for(const key of Object.keys(limits)as(keyof typeof limits)[]){const n=raw[key],[lo,hi]=limits[key];if(typeof n!=='number'||!Number.isFinite(n)||n<lo||n>hi)throw new RangeError(`Invalid ${key}`);result[key]=n}
 return result;
}
const smooth=(v:number)=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
export function redoxState(raw:RedoxInputs=defaultRedox){
 const inputs=validateRedox(raw),ch=redoxChannels[inputs.channel],active=ch.product!==null;
 const oxideInitialMol=inputs.oxideG/redoxMolarMass(ch.oxide),deliveryProgress=smooth((inputs.seconds-60)/120),gasDeliveredMol=inputs.gasMol*deliveryProgress;
 const gasStockMol=Math.max(0,inputs.gasMol-gasDeliveredMol);
 const capacityMol=active?Math.min(oxideInitialMol/ch.a,inputs.gasMol/ch.b):0;
 const deliveredCapacityMol=active?Math.min(oxideInitialMol/ch.a,gasDeliveredMol/ch.b):0;
 const endExtentMol=inputs.enabled?inputs.completion*capacityMol:0;
 const extentMol=inputs.enabled?inputs.completion*deliveredCapacityMol:0;
 const oxideConsumedMol=ch.a*extentMol,gasConsumedMol=ch.b*extentMol,metalMol=ch.c*extentMol,productMol=ch.d*extentMol;
 const oxideRemainingMol=Math.max(0,oxideInitialMol-oxideConsumedMol),gasRemainingMol=Math.max(0,gasDeliveredMol-gasConsumedMol);
 const collectionProgress=smooth((inputs.seconds-180)/30),collectedProductMol=productMol*inputs.collection*collectionProgress,uncollectedProductMol=Math.max(0,productMol-collectedProductMol);
 const oxideRemainingG=oxideRemainingMol*redoxMolarMass(ch.oxide),metalG=metalMol*redoxMolarMass(ch.metal),productG=ch.product?productMol*redoxMolarMass(ch.product):0;
 const collectedProductG=ch.product?collectedProductMol*redoxMolarMass(ch.product):0,uncollectedProductG=productG-collectedProductG;
 const compartments:{compartment:string;species:RedoxSpecies;mol:number;massG:number}[]=[
  {compartment:'Remaining oxide in boat',species:ch.oxide,mol:oxideRemainingMol,massG:oxideRemainingG},
  {compartment:'Formed metal in boat',species:ch.metal,mol:metalMol,massG:metalG},
  {compartment:'Undelivered gas stock',species:ch.gas,mol:gasStockMol,massG:gasStockMol*redoxMolarMass(ch.gas)},
  {compartment:'Unreacted delivered gas',species:ch.gas,mol:gasRemainingMol,massG:gasRemainingMol*redoxMolarMass(ch.gas)},
 ];
 if(ch.product)compartments.push({compartment:'Product before ideal collection',species:ch.product,mol:uncollectedProductMol,massG:uncollectedProductG},{compartment:'Collected product',species:ch.product,mol:collectedProductMol,massG:collectedProductG});
 const atoms=(Object.keys(redoxAtomicMasses)as RedoxAtom[]).map(atom=>{
  const inOxide=(redoxSpecies[ch.oxide]as Partial<Record<RedoxAtom,number>>)[atom]??0,inGas=(redoxSpecies[ch.gas]as Partial<Record<RedoxAtom,number>>)[atom]??0;
  const initialMol=oxideInitialMol*inOxide+inputs.gasMol*inGas;
  const accountedMol=compartments.reduce((sum,v)=>sum+v.mol*((redoxSpecies[v.species]as Partial<Record<RedoxAtom,number>>)[atom]??0),0);
  return{atom,initialMol,accountedMol,residualMol:accountedMol-initialMol,present:inOxide>0||inGas>0};
 }).filter(v=>v.present);
 const initialMassG=inputs.oxideG+inputs.gasMol*redoxMolarMass(ch.gas),accountedMassG=compartments.reduce((sum,v)=>sum+v.massG,0);
 const reductionElectronMol=metalMol*ch.metalBefore,oxidizedDonorAtomMol=gasConsumedMol*ch.donorAtoms,oxidationElectronMol=oxidizedDonorAtomMol*(ch.donorAfter-ch.donorBefore);
 const electronMol=ch.electrons*extentMol;
 const molToReferenceMl=redoxReference.gasConstantJMolK*redoxReference.temperatureK/redoxReference.pressurePa*1e6;
 const boatMassG=extentMol===0?inputs.oxideG:oxideRemainingG+metalG,boatLossG=inputs.oxideG-boatMassG;
 const oxygenPerReaction=active?redoxSpecies[ch.oxide].O*ch.a:0;
 const massInferenceSupported=active&&(extentMol===0||Math.abs(boatLossG)>128*Number.EPSILON*Math.max(inputs.oxideG,boatMassG));
 const inferredExtentMol=inputs.seconds>=210&&massInferenceSupported?(extentMol===0?0:boatLossG/(oxygenPerReaction*redoxAtomicMasses.O)):null;
 const coefficientTolerance=32*Number.EPSILON*Math.max(oxideInitialMol,active?inputs.gasMol/ch.b:0);
 const limiting=!active?'inert-gas control':!inputs.enabled?'conversion disabled':oxideInitialMol===0?'no oxide':inputs.gasMol===0?'no reducing gas':Math.abs(oxideInitialMol-inputs.gasMol/ch.b)<=coefficientTolerance?'co-limiting':oxideInitialMol<inputs.gasMol/ch.b?'oxide':'reducing gas';
 return{inputs,channel:ch,active,oxideInitialMol,deliveryProgress,gasDeliveredMol,gasStockMol,capacityMol,deliveredCapacityMol,endExtentMol,extentMol,oxideConsumedMol,oxideRemainingMol,oxideRemainingG,gasConsumedMol,gasRemainingMol,metalMol,metalG,productMol,productG,collectionProgress,collectedProductMol,uncollectedProductMol,collectedProductG,uncollectedProductG,boatMassG,boatLossG,oxygenPerReaction,massInferenceSupported,inferredExtentMol,compartments,atoms,initialMassG,accountedMassG,massResidualG:accountedMassG-initialMassG,reductionElectronMol,oxidizedDonorAtomMol,oxidationElectronMol,electronMol,electronResidualMol:oxidationElectronMol-reductionElectronMol,equivalentChargeC:electronMol*redoxReference.faradayCMol,molToReferenceMl,initialGasReferenceMl:inputs.gasMol*molToReferenceMl,stockGasReferenceMl:gasStockMol*molToReferenceMl,oxideConversion:oxideInitialMol>0?oxideConsumedMol/oxideInitialMol:null,gasConversion:inputs.gasMol>0?gasConsumedMol/inputs.gasMol:null,productRecovery:productMol>0?collectedProductMol/productMol:null,oxygenTransferredMol:active?ch.b*extentMol:0,limiting,finalRecordAvailable:inputs.seconds>=210,
  scope:'Selected net reactions CuO+H₂→Cu+H₂O and Fe₂O₃+3CO→2Fe+3CO₂; CuO/N₂ is an inert selected-channel control. Pure standardized species, chosen rounded atomic masses and complete species accounting. Real intermediate oxides, side reactions, surface films, carbon deposition, gas leakage, equilibrium and kinetics are excluded. Gas delivery from 60–180 teaching s is prescribed; the chosen conversion fraction multiplies delivered stoichiometric capacity, not a measured rate or temperature law. Enable/disable is a model conversion switch, not an ignition-temperature prediction. Ideal product collection from 180–210 s moves only chosen product into an accounted collector and does not change extent. Water phase before collection is unspecified; collected liquid water assumes ideal separation, not a computed dew point or vapour saturation. CO₂ is tracked as a product inventory. Reference reactant-gas volumes alone use ideal gas at 298.15 K and 100000 Pa; these are not hot-tube volumes, pressure predictions or STP volumes. Oxidation numbers and electron equivalents are formal bookkeeping. There are no free electron particles in the gas and no external wire current; F n(e⁻) is an equivalent charge, not measured charge passage. Ideal boat contents contain only the accounted dry oxide and metal, with no retained water film, adsorbed gas or spilled solids. Apparatus mass, water coolant and energy supplies are excluded unchanged boundaries. Inferring extent from an ideal boat-content mass loss uses the selected oxygen coefficient; a 128 machine-epsilon signal guard suppresses numerically unresolvable positive conversion and is not instrument accuracy or an uncertainty model. Final observations release at 210 teaching s; endpoint predictions remain separate. This virtual investigation is not a physical gas-handling, heating or disposal recipe. Class placement is editorial pending official mapping.'};
}
