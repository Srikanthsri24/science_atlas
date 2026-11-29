import json,copy,sys
from validate_regular_solid import verify
rows=json.load(open(sys.argv[1]));verify(rows);base=rows[0];paths=[(k,)for k in ['massG','volumeMm3','volumeCm3','densityGcm3','densityKgm3','lengthVariance','zeroVariance','massQuantVariance','massVariance','massStandardG','zeroSensitivity','massSensitivity','variance','standardDensity','expandedDensity','relativeStandard','volumeStandardCm3','lengthCovarianceMm2','coverageFactor']]+[(k,i)for k in ['indications','dimensions','dimensionSensitivities']for i in range(3)]+[('contributions',i,k)for i in range(6)for k in ['variance','fraction']]
for path in paths:
 row=copy.deepcopy(base);v=row['state']
 for key in path[:-1]:v=v[key]
 v[path[-1]]+=1
 try:verify([row])
 except(AssertionError,KeyError,ValueError):continue
 raise AssertionError(f'Escaped: {path}')
print(f'Rejected {len(paths)} numerical result, unit, sensitivity and uncertainty-budget corruptions')
