import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTs } from './load-ts.mjs';
const M = await loadTs('src/lib/chemistry/atomBalance.ts');
test('all343 offered equations conserve identity in their one-to-one partial atom mapping', () => {
  for (let hydrogen = 0; hydrogen <= 6; hydrogen++) for (let oxygen = 0; oxygen <= 6; oxygen++) for (let water = 0; water <= 6; water++) {
    const s = M.atomBalanceState({ hydrogen, oxygen, water, mapping: .5 });
    const expectedBalanced = oxygen > 0 && hydrogen === water && water === 2 * oxygen;
    assert.equal(s.balanced, expectedBalanced);
    assert.equal(s.reactants.filter(a => a.element === 'H').length, 2 * hydrogen);
    assert.equal(s.reactants.filter(a => a.element === 'O').length, 2 * oxygen);
    assert.equal(s.products.filter(a => a.element === 'H').length, 2 * water);
    assert.equal(s.products.filter(a => a.element === 'O').length, water);
    assert.equal(new Set(s.pairs.map(p => p.from)).size, s.pairs.length);
    assert.equal(new Set(s.pairs.map(p => p.to)).size, s.pairs.length);
    for (const p of s.pairs) {
      assert.equal(s.reactants.find(a => a.id === p.from).element, p.element);
      assert.equal(s.products.find(a => a.id === p.to).element, p.element);
    }
    assert.equal(s.pairs.length + s.unmatchedReactants.length, s.reactants.length);
    assert.equal(s.pairs.length + s.unmatchedProducts.length, s.products.length);
    if (expectedBalanced) assert.deepEqual(s.primitive, { hydrogen: 2, oxygen: 1, water: 2 });
    else assert.equal(s.primitive, null);
  }
});
test('empty equality is rejected and balanced multiples retain whole molecules', () => {
  const empty = M.atomBalanceState({ hydrogen: 0, oxygen: 0, water: 0, mapping: 1 });
  assert.equal(empty.empty, true); assert.equal(empty.balanced, false);
  const s = M.atomBalanceState({ hydrogen: 4, oxygen: 2, water: 4, mapping: 1 });
  assert.equal(s.divisor, 2); assert.equal(s.pairs.length, 12);
  assert.ok(s.status.includes('reduce'));
});
test('75second mapping sweep moves tokens without changing chemical-side inventories', () => {
  let previous = -1;
  for (let t = 60; t <= 135; t += .25) {
    const g = M.atomBalanceGuide(t), s = M.atomBalanceState(g.inputs);
    assert.equal(s.balanced, true); assert.equal(s.reactants.length, 6); assert.equal(s.products.length, 6);
    const progress = s.tokens.reduce((a, v) => a + v.progress, 0);
    assert.ok(progress >= previous); previous = progress;
    assert.equal(g.recordable, false);
  }
  assert.equal(previous, 6); assert.equal(M.atomBalanceGuide(165).recordable, true);
});
test('fractional molecule coefficients, unsupported stocks and invalid guide time are rejected', () => {
  for (const key of ['hydrogen', 'oxygen', 'water']) for (const value of [-1, .5, 7, NaN, Infinity]) assert.throws(() => M.atomBalanceState({ ...M.defaultAtomBalance, [key]: value }));
  for (const mapping of [-.1, 1.1, NaN, Infinity]) assert.throws(() => M.atomBalanceState({ ...M.defaultAtomBalance, mapping }));
  for (const t of [-1, 180.1, NaN, Infinity]) assert.throws(() => M.atomBalanceGuide(t));
});
