"""Check that independent audits reject corrupted recovery and practical evidence."""
import copy,json,re
from pathlib import Path
from validate_crystallization_yield import verify as numerical,reference
from validate_crystallization_report import verify as report
p=Path('reports/chemistry-expansion/CL-0142');rows=json.loads((p/'numerical-cases.json').read_text());html=(p/'fixture-practical.html').read_text();numerical(rows);report(html);count=0

def reject(fn,value):
 global count
 try:fn(value)
 except(AssertionError,KeyError,ValueError,ZeroDivisionError):count+=1
 else:raise AssertionError('Accepted a corrupted result')
for key,v in reference(rows[0]['inputs']).items():
 if isinstance(v,dict):
  for sub in v:
   bad=copy.deepcopy(rows[:1]);bad[0]['state'][key][sub]=123;reject(numerical,bad)
 else:
  bad=copy.deepcopy(rows[:1]);bad[0]['state'][key]=123;reject(numerical,bad)
# A zero original charge must not acquire a fabricated zero-percent recovery.
for key in ['recoveryPercent','crystalRecoveryPercent']:
 bad=copy.deepcopy(rows[:1]);bad[0]['state'][key]=0;reject(numerical,bad)
for match in list(re.finditer(r'<code>(.*?)</code>',html))[:41]:
 sub,out=match.group(1).split(' = ');number,unit=out.split(' ',1)
 for replacement in [sub+' = 123 '+unit,sub+' = '+number+' WRONG','123 = '+out]:reject(report,html[:match.start(1)]+replacement+html[match.end(1):])
for old,new in [('<td>20</td>','<td>123</td>'),('<td>Preparation dissolved</td>','<td>Dry recovered crop</td>'),('<td>heat</td>','<td>cool</td>'),('<h2>Observations</h2>','<h2>Missing</h2>')]:
 assert old in html;reject(report,html.replace(old,new,1))
print(f'Rejected {count} corrupt recovery, compartment, undefined-denominator, substitution, unit and report cases')
