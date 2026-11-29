"""Independent high precision integral calorimeter oracle; no app imports."""
import json,sys
from decimal import Decimal,getcontext
getcontext().prec=80
D=lambda v:Decimal(str(v))
def reference(q):
 assert all(type(q[k]) in (int,float) for k in ['fuelG','waterG','canJK','capture','lossWK','seconds'])
 mass,enthalpy={'methanol':(D('32.0419'),D('-725.7')),'ethanol':(D('46.0684'),D('-1367.6'))}[q['fuel']]
 f,w,can,eta,g,t=[D(q[k]) for k in ['fuelG','waterG','canJK','capture','lossWK','seconds']]
 assert 0<=f<=D('.4') and 50<=w<=250 and 20<=can<=80 and D('.1')<=eta<=D('.6') and 0<=g<=2 and 0<=t<=240
 rate=D('.002');ref=-enthalpy*1000/mass;wc=w*D('4.18');cap=wc+can;lam=g/cap;ex=f/rate;tb=min(t,ex);tc=t-tb;burned=min(f,rate*t);chemical=burned*ref;captured=eta*chemical;escaped=(1-eta)*chemical
 # Direct high precision exponential solution and energy difference differ
 # from the JS expm1/small-loss series evaluation.
 if lam==0:
  eheat=captured;heatloss=D(0)
 elif tb==0:
  eheat=D(0);heatloss=D(0)
 else:
  power=eta*rate*ref;eheat=power/lam*(1-(-lam*tb).exp());heatloss=captured-eheat
 stored=eheat*(-lam*tc).exp();coolloss=eheat-stored;loss=heatloss+coolloss;rise=stored/cap
 expected=dict(referenceJg=ref,waterJK=wc,totalJK=cap,decayS=lam,exhaustionS=ex,burningS=tb,coolingS=tc,burnedG=burned,remainingFuelG=f-burned,chemicalJ=chemical,capturedJ=captured,escapedJ=escaped,heatingDecay=lam*tb,coolingDecay=lam*tc,phi=(eheat/captured if captured else D(1)),endHeatingJ=eheat,heatingLossJ=heatloss,coolingLossJ=coolloss,storedJ=stored,lossJ=loss,riseK=rise,waterJ=wc*rise,canJ=can*rise,beforeBurnerG=100+f,afterBurnerG=100+f-burned,temperatureC=20+rise)
 expected.update(apparentWaterJg=wc*rise/burned if burned else None,capturedStoredJg=stored/burned if burned else None,reconstructedReferenceJg=(stored+loss)/eta/burned if burned else None,burning=(f>0 and t<ex),energyResidualJ=D(0),lossKernel=lam*tb+(-lam*tb).exp()-1)
 return expected
def check(doc):
 fields=0
 for case in doc['cases']:
  q=case['input'];got=case['output'];expected=reference(q)
  for key,value in expected.items():
   if key=='lossKernel':continue
   if value is None:assert got[key] is None
   elif type(value) is bool:assert got[key] is value
   else:
    actual=D(got[key]);assert actual.is_finite(),key
    tolerance=abs(value)*D('3e-11') if key!='energyResidualJ' else max(expected['chemicalJ'],D('1e-30'))*D('3e-12')
    assert abs(actual-value)<=tolerance,(q,key,actual,value)
   fields+=1
 return len(doc['cases']),fields
if __name__=='__main__':
 n,f=check(json.load(open(sys.argv[1])));print(f'Passed {n} calorimetry cases / {f} independent Decimal fields')
