"""Independent80digit monotone bisection, rather than the JS quadratic root."""
import json,sys
from decimal import Decimal,getcontext
getcontext().prec=80
D=lambda x:Decimal(str(x))
def reference(q):
 v=D(q['volumeMl'])/1000;c0=D(q['initialMgL']);m=D(q['carbonG']);cap=D(q['capacityMgG']);K=D(q['affinityLMg']);rate=D(q['rateMin']);t=D(q['minutes']);f=D(q['transfer']);m0=c0*v;s=m*cap
 assert D('.05')<=v<=D('.5') and 0<=c0<=100 and 0<=m<=5 and 0<=cap<=40 and 0<=K<=D('.2') and 0<=rate<=D('.5') and 0<=t<=60 and 0<=f<=1
 if not m0:ce=D(0)
 elif not K or not s:ce=c0
 else:
  low=D(0);high=c0
  for _ in range(180):
   mid=(low+high)/2;total=v*mid+s*K*mid/(1+K*mid)
   if total>m0:high=mid
   else:low=mid
  ce=(low+high)/2
 qe=s*K*ce/(1+K*ce);de=v*ce;survival=(-rate*t).exp();approach=1-survival;ads=qe*approach;diss=m0-ads
 concentration=diss/v;a=v*K;b=v+K*(s-m0)
 donor_d=diss*(1-f);receiver_d=diss*f;donor_a=ads*(1-f);filter_a=ads*f
 filtrate=None if not f else concentration;absorbance=None if filtrate is None else D('.015')*filtrate;trans=None if absorbance is None else 100*((-absorbance)*D(10).ln()).exp()
 return dict(volumeL=v,initialDyeMg=m0,siteCapacityMg=s,quadraticA=a,quadraticB=b,discriminant=b*b+4*a*m0,equilibriumMgL=ce,equilibriumAdsorbedMg=qe,equilibriumDissolvedMg=de,equilibriumBalanceMg=m0,approach=approach,survival=survival,adsorbedMg=ads,dissolvedMg=diss,concentrationMgL=concentration,donorMl=D(q['volumeMl'])*(1-f),receiverMl=D(q['volumeMl'])*f,donorDissolvedMg=donor_d,receiverDissolvedMg=receiver_d,donorCarbonG=m*(1-f),filterCarbonG=m*f,donorAdsorbedMg=donor_a,filterAdsorbedMg=filter_a,dyeAfterMg=m0,dyeResidualMg=D(0),loadingMgG=None if not m else ads/m,occupiedFraction=None if not s else ads/s,removalPercent=None if not m0 else 100*ads/m0,filtrateMgL=filtrate,absorbance=absorbance,transmissionPercent=trans)
def near(actual,value,scale=None):
 if value is None:assert actual is None;return
 actual=D(actual);assert actual.is_finite();tol=abs(value)*D('3e-11')
 if scale is not None:tol=max(tol,abs(D(scale))*D('4e-15'))
 assert abs(actual-value)<=tol,(str(actual),str(value),str(tol))
def check(doc):
 fields=0
 for case in doc['cases']:
  q=case['input'];s=case['output'];expected=reference(q)
  if 'guideSeconds' in case:
   t=D(case['guideSeconds']);assert 0<=t<=180
   minutes=min(D(30),max(D(0),(t-5)/2)) if t<65 else D(30) if t<150 else min(D(30),(t-150)*2)
   transfer=D(0) if t<65 else (t-65)/50 if t<115 else D(1) if t<130 else (t-130)/20 if t<150 else D(0) if t<165 else (t-165)/15
   guide=dict(volumeMl=250,initialMgL=40,carbonG=0 if 130<=t<150 else 2 if t>=150 else D('.5'),capacityMgG=20,affinityLMg=D('.04'),rateMin=D('.12'),minutes=minutes,transfer=transfer)
   for key,value in guide.items():near(q[key],D(value))
  for key,value in expected.items():near(s[key],value,expected['initialDyeMg'] if key=='dyeResidualMg' else None);fields+=1
  assert s['adsorbedMg']>=0 and s['dissolvedMg']>=0
 return len(doc['cases']),fields
if __name__=='__main__':
 n,f=check(json.load(open(sys.argv[1])));print(f'Passed {n} finite adsorption cases / {f} independent Decimal and bisection fields')
