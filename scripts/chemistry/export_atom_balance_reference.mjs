import { writeFileSync } from 'node:fs';
import { loadTs } from '../../tests/load-ts.mjs';
const M = await loadTs('src/lib/chemistry/atomBalance.ts'), cases = [];
for (let hydrogen = 0; hydrogen <= 6; hydrogen++) for (let oxygen = 0; oxygen <= 6; oxygen++) for (let water = 0; water <= 6; water++) for (const mapping of [0, .375, 1]) {
  const inputs = { hydrogen, oxygen, water, mapping };
  cases.push({ inputs, state: M.atomBalanceState(inputs) });
}
const guide = Array.from({ length: 361 }, (_, i) => ({ seconds: i / 2, ...M.atomBalanceGuide(i / 2) }));
writeFileSync('reports/chemistry-expansion/CL-0126/core-reference-fixtures.json', JSON.stringify({ cases, guide }));
console.log(cases.length, 'integer inventory cases and', guide.length, 'guide samples exported');
