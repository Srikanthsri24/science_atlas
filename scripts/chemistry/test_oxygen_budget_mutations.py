import copy,json,sys
from validate_oxygen_budget import check
doc=json.load(open(sys.argv[1]));check(doc);n=0
for key in ['capacityMmol','extentMmol','oxygenUsedMmol','fuelRemainingMmol','oxygenRemainingMmol','co2Mmol','coMmol','carbonMmol','waterGasMmol','releaseJ','requiredRatio']:
 changed=copy.deepcopy(doc);c=next(c for c in changed['cases'] if c['output'][key]>0);c['output'][key]*=1.02
 try:check(changed)
 except AssertionError:n+=1
 else:raise AssertionError('Accepted changed '+key)
for key in ['area','coverage','budget']:
 changed=copy.deepcopy(doc);c=next(c for c in changed['cases'] if c['output']['region'][key] is not None and c['output']['region'][key]>0);c['output']['region'][key]*=1.02
 try:check(changed)
 except AssertionError:n+=1
 else:raise AssertionError('Accepted changed region '+key)
changed=copy.deepcopy(doc);c=next(c for c in changed['cases'] if len(c['output']['region']['vertices'])==4);c['output']['region']['vertices'].pop()
try:check(changed)
except AssertionError:n+=1
else:raise AssertionError('Accepted missing polygon corner')
changed=copy.deepcopy(doc);c=next(c for c in changed['cases'] if 0<c['output']['fuelRemainingMmol']<1e-10);c['output']['fuelRemainingMmol']=0
try:check(changed)
except AssertionError:n+=1
else:raise AssertionError('Accepted erased genuine small fuel surplus')
print(f'Rejected {n} oxygen-budget numerical/region corruptions')
