import copy,json,sys
from validate_oil_cleanup import check
doc=json.load(open(sys.argv[1]));check(doc);mutations=[]
for key in ['retainedOilG','freeOilG','recoveredOilG','recoveredWaterMl','actualPourMl','receiverOilMl','receiverWaterMl','donorOilMl','donorWaterMl','balanceWetG','apparentOilGainG','correctedOilGainG','oilReceiverPercent','totalRecoveredPercent']:
 changed=copy.deepcopy(doc);s=next(c['output'] for c in changed['cases'] if c['output'][key] is not None and c['output'][key]>.01);s[key]*=1.02;mutations.append((key,changed))
changed=copy.deepcopy(doc);case=next(c for c in changed['cases'] if c['input']['pourMl']==180);case['output']['donorWaterMl']=1e-14;mutations.append(('phantom film after complete pour',changed))
changed=copy.deepcopy(doc);case=next(c for c in changed['cases'] if c['input']['pickup']<1);case['output']['balanceWetG']=0;mutations.append(('weighing before recovery',changed))
for name,changed in mutations:
 try:check(changed)
 except (AssertionError,ValueError,KeyError):pass
 else:raise AssertionError('Accepted oil-cleanup corruption '+name)
print(f'Rejected {len(mutations)} oil/film/top-pour corruptions')
