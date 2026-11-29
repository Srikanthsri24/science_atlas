import json,copy,sys
from validate_scattering_evidence import verify
rows=json.load(open(sys.argv[1]));verify(rows);base=next(r for r in rows if r['inputs']['massMg']>0and r['inputs']['sourceMw']>0and r['state']['velocityMps']>0)
paths=[(k,)for k in ['radiusM','diameterM','viscosityPas','densityContrast','velocityMps','reynolds','driftMm','suspendedHeightMm','beamLowMm','beamHighMm','occupiedLengthMm','beamOccupied','muPerM','opticalDepth','scatteredFraction','particleVolumeM3','initialMassKg','particleVolumeFraction','initialCount','suspendedCount','settlingTimeSeconds','suspendedMg','settledMg','massResidualMg','settledFraction']]+[(b,k)for b in ['persistent','settling']for k in ['occupied','transmission','divertedFraction','directMw','divertedMw','sideMw','sideSignalUw','uncollectedMw','rawSideUw','correctedSideUw','observedTransmission','energyResidualMw']]
for path in paths:
 row=copy.deepcopy(base);v=row['state']
 for k in path[:-1]:v=v[k]
 v[path[-1]]+=1
 try:verify([row])
 except(AssertionError,KeyError,ValueError):continue
 raise AssertionError(f'Escaped corruption {path}')
for key in ['particleVolumeM3','initialMassKg','particleVolumeFraction','radiusM','diameterM','velocityMps']:
 row=copy.deepcopy(base);row['state'][key]=0
 try:verify([row])
 except(AssertionError,KeyError,ValueError):continue
 raise AssertionError(f'Erased small quantity escaped {key}')
off=next(r for r in rows if r['inputs']['sourceMw']==0);row=copy.deepcopy(off);row['state']['settling']['observedTransmission']=0
try:verify([row])
except(AssertionError,KeyError,ValueError):pass
else:raise AssertionError('Source-off undefined observation became zero')
print(f'Rejected {len(paths)+7} mass, optical, timing, small-quantity and undefined-observation corruptions')
