"""Require the independent oracle to reject wrong removal, inactivation and sample validity."""
import copy,json,sys
from validate_water_purification import verify
rows=json.load(open(sys.argv[1]));base=next(r for r in rows if r['inputs']['progress']==.61 and r['inputs']['carbonCapacityMg']==6 and r['inputs']['fullLogReduction']==3 and r['inputs']['distillRecovery']==.8)
changes=[]
for method in range(4):
 for pool,key in [('main','waterMl'),('product','waterMl'),('main','saltMg'),('product','saltMg'),('main','activeEq'),('product','activeEq')]:
  changes.append((f'{method}/{pool}/{key}',lambda r,i=method,p=pool,k=key:r['branches'][i][p].__setitem__(k,r['branches'][i][p][k]*1.1+.1)))
for method,key in [(0,'suspendedMg'),(1,'dyeMg')]:changes.append((f'retained{method}',lambda r,i=method,k=key:r['branches'][i]['retained'].__setitem__(k,r['branches'][i]['retained'][k]+.1)))
for method,key in [(2,'appliedLogReduction'),(3,'latentEnergyJ'),(1,'carbonBreakthroughFraction'),(1,'outletDyeMgL')]:changes.append((key,lambda r,i=method,k=key:r['branches'][i].__setitem__(k,r['branches'][i][k]+1)))
for title,change in changes:
 bad=copy.deepcopy(base);change(bad)
 try:verify([bad])
 except AssertionError:continue
 raise AssertionError('Accepted '+title)
bad=copy.deepcopy(base);bad['branches'][1]['transferActive']=False
try:verify([bad])
except AssertionError:pass
else:raise AssertionError('Accepted false transfer state')
zero=copy.deepcopy(rows[0]);zero['branches'][0]['concentrations']['saltMgL']=0
try:verify([zero])
except AssertionError:pass
else:raise AssertionError('Accepted false clean concentration without a collected sample')
print(f'Rejected {len(changes)+2} deliberate numerical, compartment and assay-validity corruptions')
