import { writeFileSync } from 'node:fs';
import { loadTs } from '../../tests/load-ts.mjs';
const M = await loadTs('src/lib/chemistry/atomBalance.ts'), R = await loadTs('src/lib/chemistry/atomBalanceRecord.ts'), trials = [];
for (const hydrogen of [0, 1, 6]) for (const oxygen of [0, 1, 6]) for (const water of [0, 1, 6]) trials.push({ hydrogen, oxygen, water, mapping: .375, guideSeconds: null, note: '<test> & literal observation' });
for (const [hydrogen, oxygen, water] of [[2,1,2],[4,2,4],[6,3,6]]) trials.push({ hydrogen, oxygen, water, mapping: 1, guideSeconds: null, note: 'Balanced set' });
for (const guideSeconds of [0,30,50,60,90,135,164.9,165,180]) trials.push({ ...M.atomBalanceGuide(guideSeconds).inputs, guideSeconds, note: 'Guided inventory' });
writeFileSync('reports/chemistry-expansion/CL-0126/report-fixture.html', R.atomBalanceReport({ plan: 'Count each element and keep molecular subscripts fixed.', conclusion: 'Explain mismatches and reduce balanced whole-molecule ratios.', trials }));
console.log(trials.length, 'observations exported');
