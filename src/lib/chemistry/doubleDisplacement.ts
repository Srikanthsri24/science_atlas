/** CL-0171: ideal uncomplexed-ion precipitation at 25 °C.
 * Concentrations use additive nominal liquid volumes; solid displacement,
 * activities, complexes and nucleation kinetics are omitted. Teaching time
 * controls delivery/redistribution, not a measured chemical rate.
 */
export type PrecipitationProgramme = 'barium' | 'lead' | 'soluble';
export const precipitationProgrammes = {
  barium: { a: 'BaCl₂', b: 'Na₂SO₄', solid: 'BaSO₄', ratio: 1, ksp: 1.1e-10, molarMass: 233.383 },
  lead: { a: 'Pb(NO₃)₂', b: 'KI', solid: 'PbI₂', ratio: 2, ksp: 8.5e-9, molarMass: 461.00894 },
  soluble: { a: 'NaNO₃', b: 'KCl', solid: null, ratio: 1, ksp: null, molarMass: 0 },
} as const;
export interface DoubleDisplacementInputs {
  programme: PrecipitationProgramme; concentrationA: number; concentrationB: number;
  volumeAml: number; volumeBml: number; waterMl: number;
  settledFraction: number; contact: boolean; seconds: number;
}
export const defaultDoubleDisplacement: DoubleDisplacementInputs = {
  programme: 'barium', concentrationA: .1, concentrationB: .1,
  volumeAml: 25, volumeBml: 25, waterMl: 25, settledFraction: .8, contact: true, seconds: 0,
};
export function validateDoubleDisplacement(raw: DoubleDisplacementInputs): DoubleDisplacementInputs {
  if (!Object.hasOwn(precipitationProgrammes, raw.programme)) throw new Error('Unknown reaction programme');
  const ranges = { concentrationA: [0,.2], concentrationB: [0,.2], volumeAml: [10,50], volumeBml: [10,50], waterMl: [10,50], settledFraction: [0,1], seconds: [0,240] } as const;
  for (const key of Object.keys(ranges) as (keyof typeof ranges)[]) {
    const n = raw[key], [lo,hi] = ranges[key];
    if (typeof n !== 'number' || !Number.isFinite(n) || n < lo || n > hi) throw new Error(`Invalid ${key}`);
  }
  if (typeof raw.contact !== 'boolean') throw new Error('Invalid contact');
  return { ...raw };
}
/** Solve a small remaining-ion inventory to avoid subtracting almost equal
 * delivered and precipitated inventories when one ion is in large excess. */
export function precipitationEquilibrium(a: number, b: number, litres: number, ratio: 1 | 2, ksp: number) {
  if (![a,b,litres,ksp].every(Number.isFinite) || a<0 || b<0 || litres<=0 || ksp<=0 || ![1,2].includes(ratio)) throw new Error('Invalid equilibrium boundary');
  const ionicProduct = (a/litres) * (b/litres)**ratio;
  if (ionicProduct <= ksp) return { extentMol: 0, cationMol: a, anionMol: b, ionicProduct, equilibriumProduct: ionicProduct };
  const cationLimited = a <= b/ratio;
  const excess = cationLimited ? b-ratio*a : a-b/ratio;
  let lo=0, hi=cationLimited ? a : b;
  for (let i=0;i<160;i++) {
    const mid=(lo+hi)/2;
    const cation=cationLimited ? mid : excess+mid/ratio;
    const anion=cationLimited ? excess+ratio*mid : mid;
    if ((cation/litres)*(anion/litres)**ratio > ksp) hi=mid; else lo=mid;
  }
  const remaining=(lo+hi)/2;
  const cationMol=cationLimited ? remaining : excess+remaining/ratio;
  const anionMol=cationLimited ? excess+ratio*remaining : remaining;
  return { extentMol: cationLimited ? a-remaining : (b-remaining)/ratio,
    cationMol, anionMol, ionicProduct, equilibriumProduct: (cationMol/litres)*(anionMol/litres)**ratio };
}
const smooth=(n:number)=>{const t=Math.max(0,Math.min(1,n));return t*t*(3-2*t)};
export function doubleDisplacementState(raw: DoubleDisplacementInputs) {
  const inputs=validateDoubleDisplacement(raw), p=precipitationProgrammes[inputs.programme];
  const deliveryA=inputs.contact?smooth((inputs.seconds-30)/60):0;
  const deliveryB=inputs.contact?smooth((inputs.seconds-60)/120):0;
  const initialA=inputs.concentrationA*inputs.volumeAml/1000;
  const initialB=inputs.concentrationB*inputs.volumeBml/1000;
  const deliveredA=initialA*deliveryA, deliveredB=initialB*deliveryB;
  const litres=(inputs.waterMl+inputs.volumeAml*deliveryA+inputs.volumeBml*deliveryB)/1000;
  const equilibrium=p.ksp===null ? null : precipitationEquilibrium(deliveredA,deliveredB,litres,p.ratio,p.ksp);
  const solidG=(equilibrium?.extentMol??0)*p.molarMass;
  const settlingStage=smooth((inputs.seconds-180)/30);
  const settledG=solidG*inputs.settledFraction*settlingStage;
  return { inputs, programme:p, deliveryA, deliveryB, initialA, initialB, deliveredA, deliveredB,
    stockRemainingA:initialA-deliveredA, stockRemainingB:initialB-deliveredB,
    litres, equilibrium, settlingStage, solidG, settledG, suspendedG:solidG-settledG, finalRecordAvailable:inputs.seconds>=210 };
}
