"""The independent oracle must reject numerical/provenance corruptions."""
import copy,json,sys
from validate_polymer_network import verify
rows=json.load(open(sys.argv[1]));base=next(r for r in rows if r['inputs']['stressKPa']==1 and r['inputs']['elapsedSeconds']==30 and r['inputs']['activationKJMol']==40)
changes=[]
for key in ['activationJMol','arrheniusExponent','viscosityMPaS','stressMPa','forceN','loadTimeSeconds','appliedStressMPa']:
 changes.append((key,lambda r,k=key:r.__setitem__(k,r[k]*1.1+1e-5)))
for key in ['instantaneousModulusMPa','retardationSeconds','strain','viscousStrain','armElasticStrain','armStressMPa','equilibriumStressMPa','extensionMm','currentLengthMm','storedEnergyJm3','dissipatedEnergyJm3','workJm3']:
 changes.append(('network '+key,lambda r,k=key:r['panels'][1].__setitem__(k,r['panels'][1][k]*1.1+1e-5)))
changes.append(('input time provenance',lambda r:r['inputs'].__setitem__('elapsedSeconds',31)))
changes.append(('loaded flag',lambda r:r.__setitem__('loaded',False)))
for title,change in changes:
 mutated=copy.deepcopy(base);change(mutated)
 try:verify([mutated])
 except AssertionError:continue
 raise AssertionError('Oracle accepted '+title)
print(f'Rejected {len(changes)} deliberate numerical/provenance corruptions')
