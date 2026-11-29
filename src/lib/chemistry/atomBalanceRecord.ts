import { atomBalanceState, atomBalanceGuide, validateAtomBalance, type AtomBalanceInputs } from './atomBalance';
export interface AtomBalanceTrial extends AtomBalanceInputs { guideSeconds: number | null; note: string }
export interface AtomBalanceRecord { plan: string; conclusion: string; trials: AtomBalanceTrial[] }
const clean = (v: unknown) => typeof v === 'string' ? v.slice(0, 4000) : '';
const esc = (v: unknown) => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
export function validateAtomBalanceTrial(raw: unknown): AtomBalanceTrial {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new TypeError('Atom-balance observation required');
  const r = raw as AtomBalanceTrial, q = validateAtomBalance(r);
  if (r.guideSeconds !== null) {
    if (typeof r.guideSeconds !== 'number') throw new TypeError('Explicit guide time or manual null required');
    if (JSON.stringify(q) !== JSON.stringify(atomBalanceGuide(r.guideSeconds).inputs)) throw new RangeError('Guide snapshot differs from its recorded time');
  }
  return { ...q, guideSeconds: r.guideSeconds, note: clean(r.note) };
}
export function validateAtomBalanceRecord(raw: unknown): AtomBalanceRecord {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new TypeError('Atom-balance notebook required');
  const r = raw as AtomBalanceRecord;
  if (!Array.isArray(r.trials) || r.trials.length > 40) throw new RangeError('At most 40 observations');
  return { plan: clean(r.plan), conclusion: clean(r.conclusion), trials: r.trials.map(validateAtomBalanceTrial) };
}
export function atomBalanceSnapshotLabel(q: AtomBalanceTrial) {
  const s = atomBalanceState(q);
  return q.guideSeconds === null ? `Manual · ${s.status}` : q.guideSeconds < 165 ? `Guided snapshot before verification · ${s.status}` : `Verified guided inventory · ${s.status}`;
}
export const atomBalanceHeaders = [
  ['Trial', 'H2 coefficient', 'O2 coefficient', 'H2O coefficient', 'Mapping fraction', 'Guide seconds or manual', 'Snapshot status', 'Student observation'],
  ['Trial', 'Element', 'Reactant atom count', 'Product atom count', 'Products minus reactants', 'Element balanced?'],
  ['Trial', 'Reactant atoms', 'Product atoms', 'Matched H atoms', 'Matched O atoms', 'Unmatched reactant atoms', 'Unmatched product atoms', 'Nonempty balanced equation?', 'Common divisor', 'Primitive H2 coefficient', 'Primitive O2 coefficient', 'Primitive H2O coefficient'],
  ['Trial', 'Element', 'Reactant atom ID', 'Product atom ID'],
];
export function atomBalanceRows(raw: AtomBalanceTrial, index: number) {
  const q = validateAtomBalanceTrial(raw), s = atomBalanceState(q), n = index + 1;
  return [
    [[n, q.hydrogen, q.oxygen, q.water, q.mapping, q.guideSeconds ?? 'Manual', atomBalanceSnapshotLabel(q), q.note]],
    (['H', 'O'] as const).map(e => [n, e, s.counts[e].left, s.counts[e].right, s.differences[e], s.differences[e] === 0 ? 'Yes' : 'No']),
    [[n, s.reactants.length, s.products.length, s.pairs.filter(p => p.element === 'H').length, s.pairs.filter(p => p.element === 'O').length, s.unmatchedReactants.length, s.unmatchedProducts.length, s.balanced ? 'Yes' : 'No', s.divisor ?? 'Unavailable', s.primitive?.hydrogen ?? 'Unavailable', s.primitive?.oxygen ?? 'Unavailable', s.primitive?.water ?? 'Unavailable']],
    s.pairs.map(p => [n, p.element, p.from, p.to]),
  ];
}
export interface AtomBalanceWorking { key: string; title: string; formula: string; substitution: string; result: number | null; unit: string }
export function atomBalanceCalculations(q: AtomBalanceInputs): AtomBalanceWorking[] {
  const s = atomBalanceState(q), out: AtomBalanceWorking[] = [];
  const add = (key: string, title: string, formula: string, substitution: string, result: number | null, unit = 'atoms') => out.push({ key, title, formula, substitution, result, unit });
  add('leftH', 'Hydrogen on the reactant side', 'HL = 2 × a', `2 * ${q.hydrogen}`, s.counts.H.left);
  add('rightH', 'Hydrogen on the product side', 'HR = 2 × c', `2 * ${q.water}`, s.counts.H.right);
  add('differenceH', 'Hydrogen mismatch', 'dH = HR - HL', `${s.counts.H.right} - ${s.counts.H.left}`, s.differences.H);
  add('leftO', 'Oxygen on the reactant side', 'OL = 2 × b', `2 * ${q.oxygen}`, s.counts.O.left);
  add('rightO', 'Oxygen on the product side', 'OR = 1 × c', `1 * ${q.water}`, s.counts.O.right);
  add('differenceO', 'Oxygen mismatch', 'dO = OR - OL', `${s.counts.O.right} - ${s.counts.O.left}`, s.differences.O);
  add('totalL', 'Total reactant atoms', 'NL = HL + OL', `${s.counts.H.left} + ${s.counts.O.left}`, s.reactants.length);
  add('totalR', 'Total product atoms', 'NR = HR + OR', `${s.counts.H.right} + ${s.counts.O.right}`, s.products.length);
  const matchedH = Math.min(s.counts.H.left, s.counts.H.right), matchedO = Math.min(s.counts.O.left, s.counts.O.right);
  add('matchedH', 'Hydrogen correspondences', 'MH = min(HL, HR)', `min(${s.counts.H.left}, ${s.counts.H.right})`, matchedH);
  add('matchedO', 'Oxygen correspondences', 'MO = min(OL, OR)', `min(${s.counts.O.left}, ${s.counts.O.right})`, matchedO);
  add('unmatchedL', 'Unmatched reactant atoms', 'UL = NL - MH - MO', `${s.reactants.length} - ${matchedH} - ${matchedO}`, s.unmatchedReactants.length);
  add('unmatchedR', 'Unmatched product atoms', 'UR = NR - MH - MO', `${s.products.length} - ${matchedH} - ${matchedO}`, s.unmatchedProducts.length);
  add('divisor', 'Common divisor for a balanced nonempty equation', 'g = gcd(a, b, c)', s.balanced ? `gcd(${q.hydrogen}, ${q.oxygen}, ${q.water})` : 'Not evaluated', s.divisor, '1');
  for (const [key, value, result] of [['hydrogen', q.hydrogen, s.primitive?.hydrogen], ['oxygen', q.oxygen, s.primitive?.oxygen], ['water', q.water, s.primitive?.water]] as const) {
    add(`primitive:${key}`, `Reduced ${key} coefficient`, 'reduced coefficient = coefficient / g', s.balanced ? `${value} / ${s.divisor}` : 'Not evaluated', result ?? null, '1');
  }
  return out;
}
export const atomBalanceProcedure = [
  'Write a H2 + b O2 → c H2O. Predict whether each element is conserved; keep all molecular subscripts fixed.',
  'Choose whole-molecule coefficients. Count H and O independently on both equation sides before comparing total atom counts.',
  'Complete the element observation table with coefficient × subscript substitutions and products-minus-reactants differences.',
  'Follow the labelled atom correspondences. Each correspondence joins the same element once; unmatched atoms reveal an inventory mismatch.',
  'Adjust coefficients until both element differences are zero and the equation is nonempty. Empty 0 = 0 is not a chemical equation.',
  'Compare 2:1:2 with 4:2:4. Divide a balanced set by its common divisor to obtain the smallest whole-number ratio.',
  'Pause and record an unbalanced case, a balanced case and a balanced multiple. Keep guide provenance and explain the observations.',
  'Write the result and conclusion with the balanced equation, per-element counts and limitations of this symbolic model.',
];
export const atomBalanceLimitations = [
  'Virtual symbolic investigation only; no hydrogen or oxygen is ignited or physically prepared.',
  'Equation sides are separate representations, not inventories to add together in one vessel. Correspondence markers add no atoms.',
  'The moving mapping is bookkeeping, not a physical collision pathway, bond-breaking mechanism, rate or energy prediction.',
  'Molecular drawing sizes, bond lengths and angles are schematic connectivity aids; no experimental mass, volume or yield is measured.',
  'Equal total atom counts alone are insufficient. Every element must have equal counts, and the equation must be nonempty.',
];
export function atomBalanceReport(raw: unknown) {
  const r = validateAtomBalanceRecord(raw), rows = r.trials.map(atomBalanceRows);
  const titles = ['Preparation and coefficient observations', 'Element conservation observations', 'Matching and coefficient reduction', 'Individual atom correspondences'];
  const list = (values: string[]) => `<ol>${values.map(v => `<li>${esc(v)}</li>`).join('')}</ol>`;
  const tables = atomBalanceHeaders.map((headers, i) => `<h2>${titles[i]}</h2><div class="scroll"><table><caption>${titles[i]}</caption><thead><tr>${headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.flatMap(row => row[i]).map(row => `<tr>${row.map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`).join('');
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CL-0126 · Atom balancing practical</title><style>body{font:16px/1.6 system-ui;color:#172238;max-width:1100px;padding:24px;margin:auto}table{border-collapse:collapse;min-width:100%}td,th{border:1px solid #ccd5e4;padding:8px;text-align:left}.scroll{overflow:auto}article{border:1px solid #ccd5e4;padding:12px;margin:12px 0;break-inside:avoid}code,p{overflow-wrap:anywhere}code{white-space:normal}@media print{body{padding:0;font-size:10pt}.scroll{overflow:visible}table{font-size:8pt}td,th{padding:3px}}</style><h1>Balancing atoms in a simple reaction model</h1><p>CL-0126 · Class 8 · Science Atlas 360° · VisionariesAI Labs Private Limited</p><h2>Aim and prediction</h2><p>Find whole-molecule coefficients that conserve each element in H2 + O2 → H2O.</p><p>${esc(r.plan)}</p><h2>Materials and model</h2><p>Virtual identified-atom molecular trays, editable coefficients, element counters and one-to-one atom correspondence markers. No physical chemical experiment was performed.</p><h2>Procedure</h2>${list(atomBalanceProcedure)}${tables}<h2>Formulas and worked substitutions</h2>${r.trials.map((q, i) => atomBalanceCalculations(q).map(b => `<article data-trial="${i}" data-key="${esc(b.key)}"><h3>Observation ${i + 1} · ${esc(b.title)}</h3><p class="formula">${esc(b.formula)}</p><code>${esc(b.substitution)}</code><p class="result">${b.result === null ? 'Unavailable' : `${b.result} ${esc(b.unit)}`}</p></article>`).join('')).join('')}<h2>Result and conclusion</h2><p>${esc(r.conclusion)}</p><h2>Precautions and limitations</h2>${list(atomBalanceLimitations)}<script type="application/json" id="atom-balance-record-inputs">${JSON.stringify(r).replace(/</g, '\\u003c')}</script></html>`;
}
