/** Whole-molecule inventory model. Mapping is a bookkeeping storyboard, never
 * a collision pathway, hydrogen ignition experiment or measured reaction rate. */
export interface AtomBalanceInputs { hydrogen: number; oxygen: number; water: number; mapping: number }
export type BalanceElement = 'H' | 'O';
export interface BalanceAtom { id: string; molecule: string; element: BalanceElement }
export const defaultAtomBalance: AtomBalanceInputs = { hydrogen: 1, oxygen: 1, water: 1, mapping: 0 };
export function validateAtomBalance(raw: AtomBalanceInputs): AtomBalanceInputs {
  if (!raw || typeof raw !== 'object') throw new TypeError('Molecule coefficients required');
  for (const key of ['hydrogen', 'oxygen', 'water'] as const) {
    if (!Number.isInteger(raw[key]) || raw[key] < 0 || raw[key] > 6) throw new RangeError(`${key}: whole molecules 0–6`);
  }
  if (!Number.isFinite(raw.mapping) || raw.mapping < 0 || raw.mapping > 1) throw new RangeError('Mapping fraction 0–1');
  return { hydrogen: raw.hydrogen, oxygen: raw.oxygen, water: raw.water, mapping: raw.mapping };
}
function molecules(prefix: string, count: number, elements: BalanceElement[]): BalanceAtom[] {
  return Array.from({ length: count }, (_, i) => elements.map((element, j) => ({ id: `${prefix}-${i}-${j}`, molecule: `${prefix}-${i}`, element }))).flat();
}
function gcd(a: number, b: number): number { return b === 0 ? a : gcd(b, a % b); }
export function atomBalanceState(raw: AtomBalanceInputs) {
  const q = validateAtomBalance(raw);
  const reactants = [...molecules('h2', q.hydrogen, ['H', 'H']), ...molecules('o2', q.oxygen, ['O', 'O'])];
  const products = molecules('water', q.water, ['O', 'H', 'H']);
  const counts = { H: { left: 2 * q.hydrogen, right: 2 * q.water }, O: { left: 2 * q.oxygen, right: q.water } };
  const empty = reactants.length === 0 && products.length === 0;
  const balanced = !empty && counts.H.left === counts.H.right && counts.O.left === counts.O.right;
  const divisor = balanced ? gcd(gcd(q.hydrogen, q.oxygen), q.water) : null;
  const primitive = divisor === null ? null : { hydrogen: q.hydrogen / divisor, oxygen: q.oxygen / divisor, water: q.water / divisor };
  const pairs = (['H', 'O'] as const).flatMap(element => {
    const left = reactants.filter(a => a.element === element), right = products.filter(a => a.element === element);
    return left.slice(0, right.length).map((a, i) => ({ element, from: a.id, to: right[i].id }));
  });
  const mappedFrom = new Set(pairs.map(p => p.from)), mappedTo = new Set(pairs.map(p => p.to));
  // The complete inventory is unchanged by mapping progress. A token represents
  // one correspondence; it does not add an atom to either chemical equation side.
  const tokens = pairs.map((pair, i) => ({ ...pair, progress: Math.max(0, Math.min(1, q.mapping * pairs.length - i)) }));
  return { inputs: q, reactants, products, counts, empty, balanced, divisor, primitive, pairs, tokens,
    unmatchedReactants: reactants.filter(a => !mappedFrom.has(a.id)), unmatchedProducts: products.filter(a => !mappedTo.has(a.id)),
    differences: { H: counts.H.right - counts.H.left, O: counts.O.right - counts.O.left },
    status: empty ? 'Empty equality is not a chemical equation' : balanced ? divisor === 1 ? 'Balanced smallest whole-number ratio' : 'Balanced multiple; reduce the coefficients' : 'Unbalanced atom inventory',
    scope: 'Selected molecular equation H2 + O2 → H2O. Coefficients count whole molecules; subscripts stay fixed. Atom correspondences are symbolic bookkeeping, not a molecular reaction mechanism, rate, heat or yield prediction. Reactant and product trays show two equation sides, not additive inventories in one container.' };
}
export function atomBalanceGuide(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0 || seconds > 180) throw new RangeError('Guide time 0–180 seconds');
  const inputs: AtomBalanceInputs = { hydrogen: seconds < 30 ? 1 : 2, oxygen: 1, water: seconds < 50 ? 1 : 2, mapping: Math.max(0, Math.min(1, (seconds - 60) / 75)) };
  return { inputs, recordable: seconds >= 165,
    caption: seconds < 30 ? 'Count H and O separately. One H2, one O2 and one H2O do not conserve oxygen.' : seconds < 50 ? 'Changing the H2 coefficient changes the number of whole hydrogen molecules. Keep every molecular subscript fixed.' : seconds < 60 ? 'Use two water molecules. Verify four H atoms and two O atoms on each side before mapping.' : seconds < 135 ? 'Follow each labelled atom correspondence. This slow mapping proves an inventory match; it is not a reaction pathway or elapsed reaction time.' : seconds < 165 ? 'Check all six correspondences, then compare 2:1:2 with the equally balanced multiple 4:2:4.' : 'Record element counts, coefficient substitutions and the smallest whole-number ratio. State the symbolic-model limitations.' };
}
