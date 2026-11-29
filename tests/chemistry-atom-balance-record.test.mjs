import test from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { loadTs } from './load-ts.mjs';
const M = await loadTs('src/lib/chemistry/atomBalance.ts');
const R = await loadTs('src/lib/chemistry/atomBalanceRecord.ts');
const trial = (q = {}) => ({ ...M.defaultAtomBalance, guideSeconds: null, note: '', ...q });
test('all four observation tables preserve unbalanced counts, matched identities and unavailable reduction', () => {
  const rows = R.atomBalanceRows(trial(), 0);
  assert.deepEqual(rows.map(x => x.length), [1, 2, 1, 3]);
  assert.deepEqual(rows[1], [[1, 'H', 2, 2, 0, 'Yes'], [1, 'O', 2, 1, -1, 'No']]);
  assert.deepEqual(rows[2][0], [1, 4, 3, 2, 1, 1, 0, 'No', 'Unavailable', 'Unavailable', 'Unavailable', 'Unavailable']);
  rows.forEach((table, i) => table.forEach(row => assert.equal(row.length, R.atomBalanceHeaders[i].length)));
});
test('sixteen worked substitutions evaluate to their results and reduction is withheld for invalid equations', () => {
  const gcd = (...values) => { const common = (a,b) => b ? common(b,a%b) : a; return values.reduce(common); };
  for (const q of [trial(), trial({ hydrogen: 0, oxygen: 0, water: 0 }), trial({ hydrogen: 2, oxygen: 1, water: 2 }), trial({ hydrogen: 4, oxygen: 2, water: 4 }), trial({ hydrogen: 6, oxygen: 6, water: 6 })]) {
    const blocks = R.atomBalanceCalculations(q); assert.equal(blocks.length, 16);
    for (const b of blocks) {
      if (b.result === null) assert.equal(b.substitution, 'Not evaluated');
      else assert.equal(runInNewContext(b.substitution, { min: Math.min, gcd }), b.result);
    }
  }
});
test('guide provenance cannot be forged and pre-verification cases remain labelled', () => {
  const q = { ...M.atomBalanceGuide(100).inputs, guideSeconds: 100, note: 'Mapping' };
  assert.ok(R.atomBalanceSnapshotLabel(q).includes('before verification'));
  assert.deepEqual(R.validateAtomBalanceTrial(q), q);
  assert.throws(() => R.validateAtomBalanceTrial({ ...q, water: 1 }));
  assert.throws(() => R.validateAtomBalanceTrial({ ...q, guideSeconds: undefined }));
  assert.ok(R.atomBalanceSnapshotLabel({ ...M.atomBalanceGuide(180).inputs, guideSeconds: 180, note: '' }).includes('Verified guided inventory'));
});
test('standalone exam report escapes literal student HTML and round-trips all recorded inputs', () => {
  const text = '</script><img src=x onerror="alert(1)"> & observation';
  const record = { plan: text, conclusion: text, trials: [trial({ note: text }), trial({ hydrogen: 4, oxygen: 2, water: 4, mapping: 1 })] };
  const html = R.atomBalanceReport(record);
  assert.equal((html.match(/<table>/g) || []).length, 4);
  assert.equal((html.match(/<article /g) || []).length, 32);
  assert.ok(!html.includes('<img'));
  const json = html.match(/id="atom-balance-record-inputs">([\s\S]*?)<\/script>/)[1];
  assert.deepEqual(JSON.parse(json), record);
  assert.throws(() => R.validateAtomBalanceRecord({ trials: Array.from({ length: 41 }, () => trial()) }));
});
