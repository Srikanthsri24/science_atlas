import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTs } from './load-ts.mjs';
const G = await loadTs('src/lib/chemistry/atomBalanceGeometry.ts');
test('all offered stocks have separate whole-molecule tiles with connected element-labelled atoms', () => {
  for (const portrait of [false, true]) for (let hydrogen = 0; hydrogen <= 6; hydrogen++) for (let oxygen = 0; oxygen <= 6; oxygen++) for (let water = 0; water <= 6; water++) {
    const g = G.atomBalanceGeometry({ hydrogen, oxygen, water, mapping: .5 }, portrait);
    assert.equal(g.tiles.length, hydrogen + oxygen + water);
    assert.equal(g.atoms.length, hydrogen * 2 + oxygen * 2 + water * 3);
    assert.equal(g.bonds.length, hydrogen + oxygen + water * 2);
    for (const bond of g.bonds) {
      const a = g.atoms.find(a => a.id === bond.from), b = g.atoms.find(a => a.id === bond.to);
      assert.equal(a.molecule, b.molecule); assert.equal(bond.order, a.molecule.startsWith('o2-') ? 2 : 1);
    }
    for (const atom of g.atoms) for (let k = 0; k < 3; k++) {
      assert.ok(atom.position[k] - atom.radius >= g.limits.min[k]);
      assert.ok(atom.position[k] + atom.radius <= g.limits.max[k]);
    }
    for (const tile of g.tiles) assert.equal(g.atoms.filter(a => a.molecule === tile.id).length, tile.group === 'water' ? 3 : 2);
  }
});
test('mapping markers move continuously between their exact atom endpoints inside the framing envelope', () => {
  for (const portrait of [false, true]) for (let step = 0; step <= 240; step++) {
    const g = G.atomBalanceGeometry({ hydrogen: 6, oxygen: 3, water: 6, mapping: step / 240 }, portrait);
    for (const marker of g.markers) {
      for (let k = 0; k < 3; k++) assert.ok(marker.position[k] - marker.radius >= g.limits.min[k] && marker.position[k] + marker.radius <= g.limits.max[k]);
      if (marker.progress === 0 || marker.progress === 1) assert.deepEqual(marker.position, g.atoms.find(a => a.id === (marker.progress === 0 ? marker.from : marker.to)).position);
    }
    assert.equal(g.state.reactants.length, 18); assert.equal(g.state.products.length, 18);
  }
});
