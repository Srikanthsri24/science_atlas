import json,sys,copy
from validate_precipitation_mass import verify
rows=json.load(open(sys.argv[1]));verify(rows);base=next(r for r in rows if r['state']['chemistry']['precipitateG']>0 and r['inputs']['boundary']=='receiver' and r['inputs']['tareMode']=='prepared');paths=[(k,)for k in ['deliveredSolutionG','remainingStockG','receiverContentsG','initialCompleteG','receiverPhaseSumG','reconstructedCompleteG','incompleteLiquidOnlyG','incompleteMissingG','receiverPhaseResidualG','completeMassResidualG','omittedSolidResidualG']]+[(b,k)for b in ['whole','receiver','selected']for k in ['hardwareG','contentsG','incomingG','changeG','grossG','tareG','readingG','displayReadingG','weightN','readingConsistencyG','transferResidualG']]+[('chemistry',k)for k in ['precipitateG','receiverLiquidG','freeSilverMol','freeChlorideMol','receiverWaterG']]
for path in paths:
 row=copy.deepcopy(base);v=row['state']
 for p in path[:-1]:v=v[p]
 v[path[-1]]+=1
 try:verify([row])
 except(AssertionError,ValueError,KeyError):continue
 raise AssertionError(f'Corruption escaped: {path}')
print(f'Rejected {len(paths)} deliberate phase, boundary, tare and readout corruptions')
