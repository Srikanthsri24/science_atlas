"""Prove independent references reject corrupt numerical and report evidence."""
import copy,json,re
from pathlib import Path
from validate_particle_size import verify as numeric
from validate_particle_size_report import verify as report
root=Path('reports/chemistry-expansion/CL-0141');rows=json.loads((root/'numerical-cases.json').read_text());html=(root/'fixture-practical.html').read_text();numeric(rows[:1]);report(html)
count=0
def rejects(fn,value):
 global count
 try:fn(value)
 except (AssertionError,ValueError,KeyError,ZeroDivisionError):count+=1
 else:raise AssertionError('Corruption was accepted')
for key in rows[0]['state']['references'][0]:
 if key in ['id','locatorSuggested']:continue
 damaged=copy.deepcopy(rows[:1]);damaged[0]['state']['references'][0][key]=123
 rejects(numeric,damaged)
# Specifically reject a zero atomic-scale volume; an excessive absolute tolerance
# would falsely pass this mutation.
damaged=copy.deepcopy(rows[:1]);damaged[0]['state']['references'][0]['volumeM3']=0;rejects(numeric,damaged)
for key in ['diameterRatio','areaRatio','volumeRatio','surfaceVolumeRatio','equalVolumeReferenceEquivalent']:
 damaged=copy.deepcopy(rows[:1]);damaged[0]['state']['pairs'][0][key]=123;rejects(numeric,damaged)
articles=list(re.finditer(r'<code>(.*?)</code>',html))
for match in articles[:45]:
 original=match.group(1);sub,out=original.split(' = ');number,unit=out.split(' ',1)
 for replacement in [sub+' = 123 '+unit,sub+' = '+number+' WRONG','123 = '+out]:
  rejects(report,html[:match.start(1)]+replacement+html[match.end(1):])
for old,new in [('<td>0.5</td>','<td>9</td>'),('<td>A</td>','<td>X</td>'),('<td>B/A</td>','<td>A/B</td>'),('<h2>Observations</h2>','<h2>Missing</h2>')]:
 assert old in html;rejects(report,html.replace(old,new,1))
print(f'Rejected {count} corrupt geometry, zero-volume, units, substitutions and table/report cases')
