"""Ensure independent boiling and report audits reject corrupted evidence."""
import copy,json,re
from pathlib import Path
from validate_boiling_measurement import verify as numerical,reference
from validate_boiling_report import verify as report
p=Path('reports/chemistry-expansion/CL-0143')
rows=json.loads((p/'numerical-cases.json').read_text());html=(p/'fixture-practical.html').read_text()
numerical(rows);report(html);count=0
def reject(fn,value):
 global count
 try:fn(value)
 except (AssertionError,KeyError,ValueError,ZeroDivisionError,TypeError):count+=1
 else:raise AssertionError('Accepted corrupt evidence')
def leaves(value,path=()):
 if isinstance(value,dict):
  for k,v in value.items():yield from leaves(v,path+(k,))
 else:yield path
for index in [0,next(i for i,r in enumerate(rows) if r['state']['a']['boiling'])]:
 row=rows[index]
 for path in leaves(reference(row['inputs'],row['state'])):
  bad=copy.deepcopy([row]);target=bad[0]['state']
  for key in path[:-1]:target=target[key]
  target[path[-1]]=123456789
  reject(numerical,bad)
for match in list(re.finditer(r'<code data-result="([^"]*)">(.*?)</code>',html))[:60]:
 sub,out=match.group(2).split(' = ');number,unit=out.split(' ',1)
 for replacement in [sub+' = 123456789 '+unit,sub+' = '+number+' WRONG','123456789 = '+out]:reject(report,html[:match.start(2)]+replacement+html[match.end(2):])
for old,new in [('<h2>Observations</h2>','<h2>Missing</h2>'),('data-value="100"','data-value="999"'),('data-result="0.1"','data-result="999"')]:
 assert old in html;reject(report,html.replace(old,new,1))
print(f'Rejected {count} corrupt thermal, readout, onset, undefined, substitution, units and report cases')
