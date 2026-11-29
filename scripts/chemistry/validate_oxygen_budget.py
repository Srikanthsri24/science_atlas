"""Independent Decimal balances and generic half-plane clipping oracle.
Canonical decimal input values are preserved exactly for near-boundary comparisons."""
import json,sys
from decimal import Decimal,getcontext
from fractions import Fraction
getcontext().prec=80
D=lambda x:Decimal(x.numerator)/Decimal(x.denominator) if isinstance(x,Fraction) else Decimal.from_float(x) if type(x) is float else Decimal(x)
def reference(q):
 assert all(type(q[k]) in (int,float) for k in ['fuelMmol','oxygenMmol','co2Fraction','coFraction','conversion'])
 f,o,x,y,c=[Fraction(str(q[k])) for k in ['fuelMmol','oxygenMmol','co2Fraction','coFraction','conversion']]
 assert 0<=f<=2 and 0<=o<=5 and 0<=x<=1 and 0<=y<=1 and 0<=c<=1 and x+y<=1
 carbon=1-x-y;r=1+x+y/2;cap=min(f,o/r);extent=cap*c;used=r*extent
 co2=x*extent;co=y*extent;solid=carbon*extent;water=2*extent
 h=x*Fraction('-393.51')+y*Fraction('-110.53')+2*Fraction('-241.826')-Fraction('-74.87')
 values=dict(carbonFraction=carbon,requiredRatio=r,oxygenForAllMmol=f*r,capacityMmol=cap,extentMmol=extent,oxygenUsedMmol=used,fuelRemainingMmol=f-extent,oxygenRemainingMmol=o-used,co2Mmol=co2,coMmol=co,carbonMmol=solid,waterGasMmol=water,deltaHKJmol=h,releaseJ=-h*extent)
 before=dict(C=f,H=4*f,O=2*o);after=dict(C=f-extent+co2+co+solid,H=4*(f-extent)+2*water,O=2*(o-used)+2*co2+co+water)
 if not f:return values,before,after,[],None,None,None,None
 b=(o-f)/f;poly=[(Fraction(0),Fraction(0)),(Fraction(1),Fraction(0)),(Fraction(0),Fraction(1))];clipped=[]
 for a,z in zip(poly,poly[1:]+poly[:1]):
  da=b-a[0]-a[1]/2;dz=b-z[0]-z[1]/2
  if da>=0:clipped.append(a)
  if (da<0 and dz>=0) or (da>=0 and dz<0):
   u=da/(da-dz);clipped.append((a[0]+u*(z[0]-a[0]),a[1]+u*(z[1]-a[1])))
 unique=[]
 for point in clipped:
  if point not in unique:unique.append(point)
 area=abs(sum(a[0]*z[1]-z[0]*a[1] for a,z in zip(unique,unique[1:]+unique[:1])))/2 if unique else Decimal(0)
 return values,before,after,unique,area,2*area,o/f,b
def near(actual,value,scale=None):
 actual=D(actual);value=D(value);assert actual.is_finite()
 tolerance=abs(value)*Decimal('3e-11') if scale is None else max(abs(value)*Decimal('3e-11'),scale*Decimal('3e-15'))
 assert abs(actual-value)<=tolerance,(actual,value,tolerance)
def check(doc):
 fields=0
 for case in doc['cases']:
  q=case['input'];s=case['output'];values,before,after,poly,area,coverage,ratio,b=reference(q)
  for key,value in values.items():near(s[key],value);fields+=1
  for e in ['C','H','O']:near(s['before'][e],before[e]);near(s['after'][e],after[e]);fields+=2
  selected=None if not q['fuelMmol'] else Fraction(str(q['oxygenMmol']))>=values['oxygenForAllMmol']
  assert s['selectedFullConversionPossible']==selected,(q,'selected feasibility')
  assert s['oxygenLimited']==(q['fuelMmol']>0 and not selected)
  region=s['region'];assert len(region['vertices'])==len(poly),(q,'polygon vertex count')
  for key,value in [('area',area),('coverage',coverage),('oxygenPerFuel',ratio),('budget',b)]:
   if value is None:assert region[key] is None
   else:near(region[key],value)
   fields+=1
  # Compare polygon vertices by coordinates, independent of cyclic ordering.
  for x,y in poly:
   x,y=D(x),D(y)
   assert any(abs(D(a)-x)<=abs(x)*Decimal('3e-11') and abs(D(z)-y)<=abs(y)*Decimal('3e-11') for a,z in region['vertices']),(q,'missing clipping vertex',x,y)
   fields+=2
 return len(doc['cases']),fields
if __name__=='__main__':
 n,f=check(json.load(open(sys.argv[1])));print(f'Passed {n} oxygen-budget cases / {f} independent Decimal fields')
