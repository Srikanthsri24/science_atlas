import copy,json,sys
from validate_fuel_calorimetry import check
doc=json.load(open(sys.argv[1]));check(doc);count=0
for key in ['burnedG','remainingFuelG','referenceJg','chemicalJ','capturedJ','escapedJ','storedJ','heatingLossJ','coolingLossJ','waterJ','canJ','temperatureC','apparentWaterJg','reconstructedReferenceJg']:
 changed=copy.deepcopy(doc);case=next(c for c in changed['cases'] if c['output'][key] is not None and c['output'][key]>0);case['output'][key]*=1.01
 try:check(changed)
 except AssertionError:count+=1
 else:raise AssertionError('Accepted changed '+key)
changed=copy.deepcopy(doc);case=next(c for c in changed['cases'] if 0<c['output']['heatingLossJ']<1e-9);case['output']['heatingLossJ']=0
try:check(changed)
except AssertionError:count+=1
else:raise AssertionError('Accepted erased positive small heat loss')
changed=copy.deepcopy(doc);changed['cases'][0]['output']['apparentWaterJg']=0
try:check(changed)
except AssertionError:count+=1
else:raise AssertionError('Accepted defined energy per gram with zero burned mass')
print(f'Rejected {count} calorimetry numerical corruptions')
