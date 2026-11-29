"""Independent80digit oil/water/material accounts and top-layer collection.
Bulk-scale allowances are restricted to subtractive phase/weight residuals;
complete-empty endpoints are additionally required to be exactly zero.
"""
import json,sys
from decimal import Decimal,getcontext
getcontext().prec=80
D=lambda x:Decimal(str(x))
def reference(q):
 w,o,m,cap,k,t,film,p,request=[D(q[key]) for key in ['waterMl','oilMl','sorbentG','capacityGG','rateMin','minutes','filmMlG','pickup','pourMl']]
 assert 50<=w<=150 and 0<=o<=30 and 0<=m<=3 and 0<=cap<=10 and 0<=k<=D('.3') and 0<=t<=30 and 0<=film<=3 and 0<=p<=1 and 0<=request<=180 and (not request or p==1)
 rho=D('.85');initial=o*rho;capacity=m*cap;limit=min(initial,capacity);survival=(-k*t).exp();approach=1-survival;retained=limit*approach;free=initial-retained
 free_o=free/rho;recovered_dry=m*p;immersed_dry=m*(1-p);recovered_oil=retained*p;immersed_oil=retained*(1-p);wet_water=m*film*p;free_w=w-wet_water
 available=free_o+free_w;actual=min(request,available)
 if request>=available:out_o=free_o;out_w=free_w;left_o=D(0);left_w=D(0)
 else:out_o=min(actual,free_o);out_w=actual-out_o;left_o=free_o-out_o;left_w=free_w-out_w
 wet=m+recovered_oil+wet_water if p==1 else None;gain=None if wet is None else wet-m;corrected=None if wet is None else recovered_oil;total_recovered=recovered_oil+rho*out_o
 return dict(initialOilG=initial,capacityOilG=capacity,endpointOilG=limit,survival=survival,approach=approach,retainedOilG=retained,freeOilG=free,freeOilMl=free_o,recoveredDryG=recovered_dry,immersedDryG=immersed_dry,recoveredOilG=recovered_oil,immersedOilG=immersed_oil,recoveredWaterMl=wet_water,freeWaterMl=free_w,availableMl=available,actualPourMl=actual,unfilledRequestMl=request-actual,receiverOilMl=out_o,receiverWaterMl=out_w,donorOilMl=left_o,donorWaterMl=left_w,receiverOilG=rho*out_o,donorFreeOilG=rho*left_o,oilAfterG=initial,oilResidualG=D(0),waterAfterMl=w,waterResidualMl=D(0),dryAfterG=m,dryResidualG=D(0),balanceWetG=wet,apparentOilGainG=gain,correctedOilGainG=corrected,oilReceiverPercent=None if not actual else 100*out_o/actual,totalRecoveredOilG=total_recovered,surfaceRecoveredPercent=None if not initial else 100*recovered_oil/initial,totalRecoveredPercent=None if not initial else 100*total_recovered/initial)
def near(actual,value,scale=None):
 if value is None:assert actual is None;return
 a=D(actual);assert a.is_finite();tol=abs(value)*D('3e-11')
 if scale is not None:tol=max(tol,abs(D(scale))*D('4e-15'))
 assert abs(a-value)<=tol,(str(a),str(value),str(tol))
def scale_for(key,q,s):
 if key in ['oilResidualG']:return s['initialOilG']
 if key in ['waterResidualMl']:return D(q['waterMl'])
 if key in ['dryResidualG']:return D(q['sorbentG'])
 if key in ['donorOilMl','donorWaterMl','receiverWaterMl','unfilledRequestMl','donorFreeOilG']:return s['availableMl']
 if key=='apparentOilGainG':return D(q['sorbentG'])
 return None
def check(doc):
 fields=0
 for case in doc['cases']:
  q=case['input'];s=case['output'];expected=reference(q)
  for key,value in expected.items():near(s[key],value,scale_for(key,q,expected));fields+=1
  for key in ['donorOilMl','donorWaterMl','receiverOilMl','receiverWaterMl']:assert s[key]>=0,(key,q)
  if D(q['pourMl'])>expected['availableMl']+expected['availableMl']*D('1e-13'):assert s['donorOilMl']==0 and s['donorWaterMl']==0
 return len(doc['cases']),fields
if __name__=='__main__':
 n,f=check(json.load(open(sys.argv[1])));print(f'Passed {n} oil cleanup cases / {f} independent80digit oil/water/material fields')
