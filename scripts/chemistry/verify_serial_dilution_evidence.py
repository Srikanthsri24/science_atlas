"""Check captured runtime, layout and practical evidence before CL-0146 review."""
import json,re
from pathlib import Path
from validate_serial_dilution_report import check
p=Path('reports/chemistry-expansion/CL-0146')
for name in ['playback-2d.json','playback-3d.json']:
 r=json.loads((p/name).read_text());assert float(r['samples'][-1]['guide'])==180;assert r['samples'][-1]['at']-r['startedAt']>=179000;assert all(float(a['guide'])<float(b['guide'])for a,b in zip(r['samples'],r['samples'][1:]));print(name, 'completed 180 s')
r=json.loads((p/'playback-custom.json').read_text());assert '120.0/120 s'in r['samples'][-1]['caption'];assert r['samples'][-1]['at']-r['startedAt']>=119000;assert '220 s'in r['samples'][-1]['phase'];print('Selected five-stage protocol completed 120 s')
r=json.loads((p/'layout-final.json').read_text());assert len(r)==88
for a in r:assert a['apparatusHeight']>=100 and not a['captionScroll']and a['scrollWidth']<=a['width'],a
r=json.loads((p/'layout-review.json').read_text());assert len(r['dark'])==16 and len(r['captionChecks'])==36 and len(r['finalClearance'])==20
for a in r['dark']:assert a['apparatusHeight']>=100 and not a['captionScroll']and a['scrollWidth']<=a['width'],a
for a in r['captionChecks']:assert not a['captionClipped']and a['apparatusHeight']>=100 and a['scrollWidth']<=a['width'],a
for a in r['finalClearance']:assert not a['clipped'],a
print('Passed 104 final light/dark layouts, 36 caption checks and 20 focused label checks')
r=json.loads((p/'browser-controls.json').read_text());assert len(r['endpoints'])==14 and len(r['presets'])==5;assert r['inspectionClamp']['selected']=='2';assert '<img'in r['persistenceLiteral']['plan']and '</script>'in r['persistenceLiteral']['conclusion'];assert '<img'not in r['persistenceFinal']['plan'];assert r['persistenceFinal']['tables']==22 and r['persistenceFinal']['rows']==77
r=json.loads((p/'native-controls.json').read_text());assert r['before']==r['after'];assert (p/'native-before.png').read_bytes()!=(p/'native-orbit.png').read_bytes();assert (p/'native-orbit.png').read_bytes()!=(p/'native-zoom.png').read_bytes();print('Native camera interactions preserved the paused experiment')
n,c=check(p/'exam-example-practical.html');assert n==22 and c==1353;print('Verified readable practical:22 observations/1353 numeric substitutions')
for name,n in [('core-tests-final.txt',17),('full-regression.txt',3972),('catalogue-navigation.txt',2)]:
 t=(p/name).read_text();assert re.search(r'pass\s+'+str(n)+r'\b',t)and re.search(r'fail\s+0\b',t),name
print('17 focused tests,3972 regression tests and2 catalogue navigation tests passed')
