import copy,json,sys
from validate_combustion_channels import check
base=json.load(open(sys.argv[1]));check(base)
fields=['extentMol','fuelRemainingMol','oxygenRemainingMol','co2Mol','coMol','graphiteMol','waterGasMol','deltaHKJmol','releasedJ','carbonAfterMol','hydrogenAfterMol','oxygenAfterMol']
count=0
for field in fields:
    doc=copy.deepcopy(base)
    item=next(c for c in doc['cases'] if c['output'][field]!=0)
    item['output'][field]*=1.02
    try:check(doc)
    except AssertionError:count+=1
    else:raise AssertionError('Oracle accepted changed '+field)
for channel in ['complete','carbon-monoxide','solid-carbon']:
    doc=copy.deepcopy(base);item=next(c for c in doc['cases'] if c['input']['channel']==channel and 0<c['output']['extentMol']<1e-12)
    item['output']['extentMol']=0
    try:check(doc)
    except AssertionError:count+=1
    else:raise AssertionError('Oracle accepted erased tiny extent')
print(f'Rejected {count} independent numerical corruptions')
