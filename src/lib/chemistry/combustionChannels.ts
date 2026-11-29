/** Selected reaction-channel comparison, not a prediction of real exhaust composition.
 * Extent is prescribed by the learner; no kinetics or flame-temperature model. */
export type CombustionChannel = 'complete' | 'carbon-monoxide' | 'solid-carbon';
export const combustionChannels = {
  complete: { title: 'Carbon dioxide channel', oxygenRatio: 2, carbonProduct: 'CO2', formationKJmol: -393.51, equation: 'CH₄ + 2O₂ → CO₂ + 2H₂O(g)' },
  'carbon-monoxide': { title: 'Carbon monoxide channel', oxygenRatio: 1.5, carbonProduct: 'CO', formationKJmol: -110.53, equation: '2CH₄ + 3O₂ → 2CO + 4H₂O(g)' },
  'solid-carbon': { title: 'Solid carbon reference channel', oxygenRatio: 1, carbonProduct: 'C', formationKJmol: 0, equation: 'CH₄ + O₂ → C(s, graphite) + 2H₂O(g)' },
} as const;
export const channelFormation = { methane: -74.87, waterGas: -241.826, oxygen: 0 } as const;
export interface ChannelInputs { channel: CombustionChannel; fuelMmol: number; oxygenMmol: number; conversion: number }
export const defaultChannelInputs: ChannelInputs = { channel: 'complete', fuelMmol: 1, oxygenMmol: 2, conversion: 1 };
export function validateChannelInputs(raw: unknown): ChannelInputs {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new TypeError('Reaction preparation required');
  const q = raw as ChannelInputs;
  if (!Object.hasOwn(combustionChannels, q.channel)) throw new RangeError('Choose an explicit reaction channel');
  for (const [key, max] of [['fuelMmol', 2], ['oxygenMmol', 4], ['conversion', 1]] as const) {
    if (typeof q[key] !== 'number' || !Number.isFinite(q[key]) || q[key] < 0 || q[key] > max) throw new RangeError(key);
  }
  return { channel: q.channel, fuelMmol: q.fuelMmol, oxygenMmol: q.oxygenMmol, conversion: q.conversion };
}
export function combustionChannelState(raw: unknown) {
  const q = validateChannelInputs(raw), channel = combustionChannels[q.channel];
  const fuelMol = q.fuelMmol / 1000, oxygenMol = q.oxygenMmol / 1000;
  const capacityMol = Math.min(fuelMol, oxygenMol / channel.oxygenRatio);
  const extentMol = capacityMol * q.conversion;
  // At complete oxygen-limited conversion the finite oxygen stock is exhausted
  // exactly. Dividing and multiplying its ratio can otherwise leave a false
  // positive remainder of one floating-point rounding unit.
  const oxygenUsedMol = q.conversion === 1 && capacityMol === oxygenMol / channel.oxygenRatio ? oxygenMol : extentMol * channel.oxygenRatio;
  const fuelRemainingMol = Math.max(0, fuelMol - extentMol), oxygenRemainingMol = Math.max(0, oxygenMol - oxygenUsedMol);
  const co2Mol = q.channel === 'complete' ? extentMol : 0;
  const coMol = q.channel === 'carbon-monoxide' ? extentMol : 0;
  const graphiteMol = q.channel === 'solid-carbon' ? extentMol : 0;
  const waterGasMol = 2 * extentMol;
  const deltaHKJmol = channel.formationKJmol + 2 * channelFormation.waterGas - channelFormation.methane;
  const releasedJ = -deltaHKJmol * 1000 * extentMol;
  const carbonBeforeMol = fuelMol, carbonAfterMol = fuelRemainingMol + co2Mol + coMol + graphiteMol;
  const hydrogenBeforeMol = 4 * fuelMol, hydrogenAfterMol = 4 * fuelRemainingMol + 2 * waterGasMol;
  const oxygenBeforeMol = 2 * oxygenMol, oxygenAfterMol = 2 * oxygenRemainingMol + 2 * co2Mol + coMol + waterGasMol;
  return { inputs: q, channel, fuelMol, oxygenMol, capacityMol, extentMol, oxygenUsedMol, fuelRemainingMol, oxygenRemainingMol,
    co2Mol, coMol, graphiteMol, waterGasMol, deltaHKJmol, releasedJ,
    carbonBeforeMol, carbonAfterMol, hydrogenBeforeMol, hydrogenAfterMol, oxygenBeforeMol, oxygenAfterMol };
}
/** Equal preparation and equal fractional progress; each channel retains its own capacity. */
export function compareCombustionChannels(fuelMmol: number, oxygenMmol: number, conversion = 1) {
  return (Object.keys(combustionChannels) as CombustionChannel[]).map(channel => combustionChannelState({ channel, fuelMmol, oxygenMmol, conversion }));
}
