import copy,json,sys
from validate_biodegradation import check
doc=json.load(open(sys.argv[1]));check(doc,ode=False);mutations=[]
for key in ['coarseMgC','fineMgC','substrateMgC','biomassMgC','respiredMgC','co2Mg','theoreticalCo2Mg','netCapturedMg','blankMg','grossCapturedMg','uncapturedMg','correctedCo2Mg','mineralizedPercent','respirationMgCDay','convolutionDays']:
 changed=copy.deepcopy(doc)
 lane=next(lane for case in changed['cases'] for lane in case['output']['lanes'] if lane[key] is not None and lane[key]>0)
 lane[key]*=1.02;mutations.append((key,changed))
changed=copy.deepcopy(doc);changed['cases'][0]['output']['lanes'][0]['mineralizedPercent']=0
mutations.append(('zero-carbon normalized result',changed))
changed=copy.deepcopy(doc);changed['cases'][-1]['output']['lanes'].reverse();mutations.append(('swapped reference identity',changed))
for name,changed in mutations:
 try:check(changed,ode=False)
 except (AssertionError,ValueError,KeyError):pass
 else:raise AssertionError('Accepted corrupted reference '+name)
print(f'Rejected {len(mutations)} biodegradation carbon/CO2/reference corruptions')
