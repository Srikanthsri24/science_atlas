"""Independent reference must reject wrong composition, units, cap volume and forces."""
import copy,json,sys
from validate_alloy_composition import verify
rows=json.load(open(sys.argv[1]));base=next(r for r in rows if r['inputs']['zincMassFraction']==.3 and r['inputs']['volumeCorrection']==.04 and r['inputs']['lowering']==.5)
keys=['copperMassG','zincMassG','copperMol','zincMol','zincAtomFraction','additiveVolumeMl','compositionShape','volumeMultiplier','excessVolumeMl','volumeMl','densityGml','arithmeticDensityGml','zincAdditiveVolumeFraction','radiusCm','areaCm2','submergedFraction','submergedMl','levelCm','centreYcm','massKg','weightN','buoyancyN','tensionN','reconstructedSubmergedMl','partialCandidateDensityGml']
for key in keys:
 bad=copy.deepcopy(base);bad[key]=bad[key]*1.1+.01
 try:verify([bad])
 except AssertionError:continue
 raise AssertionError('Accepted wrong '+key)
for key,value in [('fullySubmerged',True),('hydrostaticDensityGml',base['densityGml'])]:
 bad=copy.deepcopy(base);bad[key]=value
 try:verify([bad])
 except AssertionError:continue
 raise AssertionError('Accepted invalid partial-immersion inference')
print(f'Rejected {len(keys)+2} deliberate numerical/validity corruptions')
