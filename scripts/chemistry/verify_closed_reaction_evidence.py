"""Verify captured runtime, responsive, control and practical evidence for CL-0147."""
import json,re
from pathlib import Path
from validate_closed_reaction_report import check
from validate_closed_reaction import reference
p=Path('reports/chemistry-expansion/CL-0147')
for name in ['playback-2d.json','playback-3d.json']:
 r=json.loads((p/name).read_text());assert float(r['samples'][-1]['guide'])==180;assert r['samples'][-1]['at']-r['startedAt']>=179000;assert all(float(a['guide'])<float(b['guide'])for a,b in zip(r['samples'],r['samples'][1:]));print(name,'completed180s')
r=json.loads((p/'playback-custom.json').read_text());assert '120.0/120 s'in r['samples'][-1]['caption'];assert r['samples'][-1]['at']-r['startedAt']>=119000;print('Selected protocol completed120s')
r=json.loads((p/'layout-review.json').read_text());assert len(r['finalLight'])==88 and len(r['finalClearance'])==48 and len(r['captions'])==36
for a in r['finalLight']:assert a['apparatusHeight']>=100 and not a['captionClipped']and a['scrollWidth']<=a['width']and not a['summaryClipped']and not a['summaryOutside']and a['summaryEligible']==a['summaryVisible'],a
for a in r['finalClearance']:assert not a['clipped']and not a['overlaps'],a
for a in r['captions']:assert a['apparatusHeight']>=100 and not a['captionClipped']and a['scrollWidth']<=a['width'],a
r=json.loads((p/'layout-final-dark.json').read_text());assert len(r)==16
for a in r:assert a['apparatusHeight']>=100 and not a['captionClipped']and a['scrollWidth']<=a['width']and not a['summaryClipped']and a['summaryVisible']==a['summaryEligible'],a
print('Passed104final light/dark layouts,48SVGlabel checks and36caption checks')
r=json.loads((p/'browser-controls.json').read_text());assert len(r['presets'])==6 and len(r['endpoints'])==14;assert r['viewParametersBefore']==r['viewParametersAfter'];assert r['svgControls']['before']-r['svgControls']['after']==30 and r['svgControls']['labelsBefore']>r['svgControls']['labelsAfter'];assert '<img'in r['literalPersistence']['plan']and '</script>'in r['literalPersistence']['conclusion'];assert '<img'not in r['finalPersistence']['plan'];assert r['finalPersistence']['rows']==[25,25,25]
r=json.loads((p/'native-controls.json').read_text());assert r['before']==r['after'];assert(p/'native-before.png').read_bytes()!=(p/'native-orbit.png').read_bytes();assert(p/'native-orbit.png').read_bytes()!=(p/'native-zoom.png').read_bytes();print('Native camera and view-only controls preserved preparation and paused state')
n,c=check(p/'browser-practical-final.html');assert(n,c)==(25,873);n,c=check(p/'exam-example-practical.html');assert(n,c)==(4,140)
html=(p/'browser-practical-final.html').read_text();trials=json.loads(re.search(r'id="closed-reaction-record-inputs">(.*?)</script>',html,re.S)[1])['trials'];assert trials[22]['sequenceSeconds']==120 and trials[22]['seconds']==124.5;flight={k:trials[23][k]for k in ['bicarbonateG','acidMl','acidM','temperatureK','gasVolumeMl','transferSeconds','seconds']};s=reference(flight);assert s['extentMol']==0 and s['inFlightG']>0;print('Verified25captured observations/873numeric substitutions and4-observation exam example/140substitutions; pre-arrival material stays accounted')
for name,count in [('core-tests-final.txt',14),('full-regression.txt',3986)]:
 text=(p/name).read_text();assert re.search(r'pass\s+'+str(count)+r'\b',text)and re.search(r'fail\s+0\b',text),name
print('14focused tests and3986regression tests passed')
r=json.loads((p/'chart-check.json').read_text());assert r['time']=='140'and '140'in r['axisText']and not r['invalidPaths']and r['rows']==[25,25,25];print('Post-protocol graph includes the actual140sstate without invalid coordinates')
