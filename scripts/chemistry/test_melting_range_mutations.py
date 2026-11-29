"""Require the independent auditors to reject corrupted thermal/event evidence."""
import copy,json,re
from pathlib import Path
from validate_melting_range import verify as numerical,reference
from validate_melting_range_report import verify as report
p=Path('reports/chemistry-expansion/CL-0145');rows=json.loads((p/'numerical-cases.json').read_text());html=(p/'fixture-practical.html').read_text();report(html);count=0

def reject(fn,value):
 global count
 try:fn(value)
 except(AssertionError,KeyError,ValueError,ZeroDivisionError,TypeError):count+=1
 else:raise AssertionError('Accepted corrupt evidence')
def leaves(v,path=()):
 if isinstance(v,dict):
  for k,a in v.items():yield from leaves(a,path+(k,))
 else:yield path
for row in [rows[0],rows[-1]]:
 for path in leaves(reference(row['inputs'],row['state'])):
  bad=copy.deepcopy([row]);target=bad[0]['state']
  for k in path[:-1]:target=target[k]
  target[path[-1]]=123456789;reject(numerical,bad)
for match in list(re.finditer(r'<code data-result="([^"]*)">(.*?)</code>',html))[:55]:
 sub,out=match.group(2).split(' = ');number,unit=out.split(' ',1)
 for replacement in [sub+' = 123456789 '+unit,sub+' = '+number+' WRONG','123456789 = '+out]:reject(report,html[:match.start(2)]+replacement+html[match.end(2):])
for old,new in [('<h2>Observations</h2>','<h2>Missing</h2>'),('data-value="0.005"','data-value="999"'),('data-result="0.0075"','data-result="999"')]:
 assert old in html;reject(report,html.replace(old,new,1))
print(f'Rejected {count} corrupt heat, mass, event, measurement, undefined, substitution, units and report cases')
