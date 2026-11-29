import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTs } from './load-ts.mjs';
const M = await loadTs('src/lib/chemistry/combustionChannels.ts');
const near = (a,b) => assert.ok(Math.abs(a-b) <= 2e-12 * Math.max(Math.abs(b),1e-12), `${a} != ${b}`);
test('gas-water reference releases for one mmol methane are channel-specific', () => {
  const states=M.compareCombustionChannels(1,2);
  [802.292,519.312,408.782].forEach((heat,i)=>near(states[i].releasedJ,heat));
  assert.deepEqual(states.map(s=>s.oxygenRemainingMol),[0,.0005,.001]);
  assert.equal(states[1].channel.equation,'2CH₄ + 3O₂ → 2CO + 4H₂O(g)');
});
test('finite stocks and all element accounts survive preparation/progress grid', () => {
  for(const f of [0,.000001,.1,1,2]) for(const o of [0,.000001,.1,1,4]) for(const c of [0,.01,.5,1]) {
    for(const s of M.compareCombustionChannels(f,o,c)) {
      near(s.carbonBeforeMol,s.carbonAfterMol);near(s.hydrogenBeforeMol,s.hydrogenAfterMol);near(s.oxygenBeforeMol,s.oxygenAfterMol);
      assert.ok(s.fuelRemainingMol>=0 && s.oxygenRemainingMol>=0);
      near(s.co2Mol+s.coMol+s.graphiteMol,s.extentMol);near(s.waterGasMol,2*s.extentMol);
      near(s.extentMol,Math.min(f/1000,o/1000/s.channel.oxygenRatio)*c);
    }
  }
});
test('channel selection is explicit and invalid inputs never silently clamp', () => {
  for(const bad of [null,[],{}, {...M.defaultChannelInputs,channel:'toString'}, {...M.defaultChannelInputs,conversion:NaN}, {...M.defaultChannelInputs,fuelMmol:-1}, {...M.defaultChannelInputs,oxygenMmol:5}, {...M.defaultChannelInputs,conversion:1.01}]) assert.throws(()=>M.combustionChannelState(bad));
});
test('fully consumed oxygen has no rounding-generated phantom stock',()=>{
 const s=M.combustionChannelState({channel:'carbon-monoxide',fuelMmol:1.4917565085925162,oxygenMmol:.9492018073797226,conversion:1});
 assert.equal(s.oxygenRemainingMol,0);assert.equal(s.oxygenUsedMol,s.oxygenMol);assert.ok(s.fuelRemainingMol>0);
});
