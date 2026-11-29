"""Independent Decimal sphere geometry and exponential field interpolation."""
from decimal import Decimal as D,getcontext
import json,sys
getcontext().prec=70
PI=D('3.141592653589793238462643383279502884197169399375105820974944592307816')
def verify(rows):
 count=0
 def check(actual,expected,label):
  nonlocal count
  a=D(str(actual));assert a.is_finite(),label
  # Relative tolerance with an appropriately tiny absolute floor: a zero volume
  # must fail even for the smallest permitted 0.2 nm reference.
  assert abs(a-expected)<=max(abs(expected)*D('3e-13'),D('1e-60')),(label,a,expected)
  count+=1
 for row in rows:
  q={k:D(str(v))for k,v in row['inputs'].items()};ds=[q[k]for k in ['aNm','bNm','cNm']];largest=max(ds)
  for d,r in zip(ds,row['state']['references']):
   m=d/D(10)**9;field=q['fieldFactor']*largest*((d/largest).ln()*q['zoomMix']).exp()
   expected=dict(diameterNm=d,diameterUm=d/1000,diameterM=m,radiusM=m/2,areaM2=PI*m*m,volumeM3=PI*m*m*m/6,surfaceVolumePerM=6/m,fieldNm=field,fieldUm=field/1000,diameterFraction=d/field,diameterPercent=100*d/field,quarterFieldNm=field/4,probeDistanceNm=d*q['probePhase'],logDiameterNm=d.log10())
   for k,v in expected.items():check(r[k],v,k)
   # Exactly on the display threshold, JS roundoff can choose either locator.
   if abs(d/field-D('.01'))>D('1e-14'):assert r['locatorSuggested']==(d/field<D('.01'))
  for (a,b),p in zip([(0,1),(0,2),(1,2)],row['state']['pairs']):
   ratio=ds[b]/ds[a]
   for k,v in dict(diameterRatio=ratio,areaRatio=ratio**2,volumeRatio=ratio**3,surfaceVolumeRatio=1/ratio,equalVolumeReferenceEquivalent=ratio**3).items():check(p[k],v,k)
 return count
if __name__=='__main__':
 rows=json.load(open(sys.argv[1]));print(f'Passed {len(rows)} cases / {verify(rows)} independent geometric and scale quantities')
