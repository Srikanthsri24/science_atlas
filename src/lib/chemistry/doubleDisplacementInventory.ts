import { doubleDisplacementState, type DoubleDisplacementInputs, type PrecipitationProgramme } from './doubleDisplacement';
// Chosen rounded atomic masses, g/mol. Every compound mass is derived from
// this same basis; no hydrate preparation or certified uncertainty is implied.
export const precipitationAtoms = { Ba:137.327, Na:22.990, Cl:35.45, S:32.06, O:15.999, Pb:207.2, I:126.90447, K:39.0983, N:14.007 } as const;
export type PrecipitationAtom = keyof typeof precipitationAtoms;
export const precipitationIons = {
  Ba:{label:'Ba²⁺',charge:2,atoms:{Ba:1}}, Na:{label:'Na⁺',charge:1,atoms:{Na:1}},
  Cl:{label:'Cl⁻',charge:-1,atoms:{Cl:1}}, SO4:{label:'SO₄²⁻',charge:-2,atoms:{S:1,O:4}},
  Pb:{label:'Pb²⁺',charge:2,atoms:{Pb:1}}, NO3:{label:'NO₃⁻',charge:-1,atoms:{N:1,O:3}},
  K:{label:'K⁺',charge:1,atoms:{K:1}}, I:{label:'I⁻',charge:-1,atoms:{I:1}},
} as const;
export type PrecipitationIon=keyof typeof precipitationIons;
type IonAmounts=Partial<Record<PrecipitationIon,number>>;
interface Channel { stockA:IonAmounts;stockB:IonAmounts;consumed:IonAmounts;cation:PrecipitationIon|null;anion:PrecipitationIon|null;molecular:string;ionic:string;net:string;spectators:string }
export const precipitationChannels:Record<PrecipitationProgramme,Channel>={
  barium:{stockA:{Ba:1,Cl:2},stockB:{Na:2,SO4:1},consumed:{Ba:1,SO4:1},cation:'Ba',anion:'SO4',molecular:'BaCl₂(aq) + Na₂SO₄(aq) → BaSO₄(s) + 2NaCl(aq)',ionic:'Ba²⁺ + 2Cl⁻ + 2Na⁺ + SO₄²⁻ → BaSO₄(s) + 2Na⁺ + 2Cl⁻',net:'Ba²⁺(aq) + SO₄²⁻(aq) → BaSO₄(s)',spectators:'Na⁺ and Cl⁻'},
  lead:{stockA:{Pb:1,NO3:2},stockB:{K:1,I:1},consumed:{Pb:1,I:2},cation:'Pb',anion:'I',molecular:'Pb(NO₃)₂(aq) + 2KI(aq) → PbI₂(s) + 2KNO₃(aq)',ionic:'Pb²⁺ + 2NO₃⁻ + 2K⁺ + 2I⁻ → PbI₂(s) + 2K⁺ + 2NO₃⁻',net:'Pb²⁺(aq) + 2I⁻(aq) → PbI₂(s)',spectators:'K⁺ and NO₃⁻'},
  soluble:{stockA:{Na:1,NO3:1},stockB:{K:1,Cl:1},consumed:{},cation:null,anion:null,molecular:'NaNO₃(aq) + KCl(aq): all selected ions remain dissolved',ionic:'Na⁺ + NO₃⁻ + K⁺ + Cl⁻ → Na⁺ + NO₃⁻ + K⁺ + Cl⁻',net:'No net ionic precipitation reaction',spectators:'All four ion types cancel; formal partner exchange does not establish a reaction'},
};
const keys=Object.keys(precipitationIons) as PrecipitationIon[];
export const ionMolarMass=(ion:PrecipitationIon)=>Object.entries(precipitationIons[ion].atoms).reduce((n,[a,c])=>n+c*precipitationAtoms[a as PrecipitationAtom],0);
export function doubleDisplacementInventory(inputs:DoubleDisplacementInputs){
  const state=doubleDisplacementState(inputs),channel=precipitationChannels[state.inputs.programme],extent=state.equilibrium?.extentMol??0;
  const ions=keys.filter(id=>channel.stockA[id]||channel.stockB[id]).map(id=>{
    const a=channel.stockA[id]??0,b=channel.stockB[id]??0,consumed=channel.consumed[id]??0;
    const initialMol=a*state.initialA+b*state.initialB;
    const stockMol=a*state.stockRemainingA+b*state.stockRemainingB;
    const deliveredMol=a*state.deliveredA+b*state.deliveredB;
    // Preserve the solver's stable free-ion values instead of subtracting
    // almost equal inventories under a large stoichiometric excess.
    const dissolvedMol=id===channel.cation?state.equilibrium!.cationMol:id===channel.anion?state.equilibrium!.anionMol:deliveredMol;
    return {id,label:precipitationIons[id].label,charge:precipitationIons[id].charge,initialMol,stockMol,deliveredMol,dissolvedMol,solidMol:consumed*extent,spectator:consumed===0,molarMass:ionMolarMass(id)};
  });
  const atomBalances=(Object.keys(precipitationAtoms) as PrecipitationAtom[]).map(atom=>{
    let initialMol=0,stockMol=0,dissolvedMol=0,solidMol=0;
    for(const ion of ions){const count=(precipitationIons[ion.id].atoms as Partial<Record<PrecipitationAtom,number>>)[atom]??0;initialMol+=count*ion.initialMol;stockMol+=count*ion.stockMol;dissolvedMol+=count*ion.dissolvedMol;solidMol+=count*ion.solidMol}
    return {atom,initialMol,stockMol,dissolvedMol,solidMol,residualMol:stockMol+dissolvedMol+solidMol-initialMol};
  }).filter(a=>a.initialMol>0||ions.some(i=>(precipitationIons[i.id].atoms as Partial<Record<PrecipitationAtom,number>>)[a.atom]));
  const initialSoluteG=ions.reduce((n,i)=>n+i.initialMol*i.molarMass,0);
  const stockSoluteG=ions.reduce((n,i)=>n+i.stockMol*i.molarMass,0);
  const dissolvedSoluteG=ions.reduce((n,i)=>n+i.dissolvedMol*i.molarMass,0);
  const positiveEqMol=ions.reduce((n,i)=>n+Math.max(0,i.charge)*i.dissolvedMol,0);
  const negativeEqMol=ions.reduce((n,i)=>n+Math.min(0,i.charge)*i.dissolvedMol,0);
  return {...state,channel,ions,atomBalances,initialSoluteG,stockSoluteG,dissolvedSoluteG,
    accountedSoluteG:stockSoluteG+dissolvedSoluteG+state.solidG,
    massResidualG:stockSoluteG+dissolvedSoluteG+state.solidG-initialSoluteG,
    positiveEqMol,negativeEqMol,chargeResidualEqMol:positiveEqMol+negativeEqMol,
    stockChargeResidualEqMol:ions.reduce((n,i)=>n+i.charge*i.stockMol,0),
    scope:'Virtual ideal uncomplexed-ion model at 25 °C; nominal additive liquid volumes. Ksp uses activity ≈ concentration / (1 mol L−1). Complexation, activity coefficients, nucleation barriers, solid displacement, photochemistry and measured reaction/settling rates are omitted. Teaching-time delivery and chosen settling redistribution are prescribed. Solute-only mass accounts exclude unchanged water; they are not gross balance readings. No physical preparation or disposal procedure is provided.'};
}
