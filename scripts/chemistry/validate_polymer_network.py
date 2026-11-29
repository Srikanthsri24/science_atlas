"""Independent 80-digit constitutive/energy oracle, using Decimal SI quantities."""
from decimal import Decimal as D,getcontext
import json,sys
getcontext().prec=80
R=D('8.31446261815324')
def reference(q):
 q={k:D(v) for k,v in q.items()};E=q['armModulusMPa']*10**6;eq=q['networkModulusMPa']*10**6;T=q['temperatureK'];A=q['activationKJMol']*1000/R*(1/T-1/D('293.15'));eta=q['viscosityRefMPaS']*10**6*A.exp();s=q['stressKPa']*1000;t=q['elapsedSeconds'];h=q['holdSeconds'];on=t<h;u=min(t,h);r=max(D(0),t-h);applied=s if on else D(0)
 result=dict(activationJMol=q['activationKJMol']*1000,arrheniusExponent=A,viscosityMPaS=eta/10**6,stressMPa=s/10**6,loadTimeSeconds=u,recoverySeconds=r,appliedStressMPa=applied/10**6,forceN=applied*q['areaMm2']/10**6,loaded=on)
 panels=[]
 for e in [D(0),eq]:
  total=E+e
  # Independent compliance superposition, with an exact e=0 limit.
  if not e:
   v=s*u/eta;strain=(s/E if on else 0)+v;arm=applied;tau=None;diss=s*s*u/eta;work=diss+(s*s/(2*E) if on else 0)
  else:
   tau=eta*(1/E+1/e);decay=(-u/tau).exp();after=(-r/tau).exp();v=s/e*(1-decay)*(1 if on else after)
   strain=s*(1/total+E/(e*total)*(1-decay)) if on else s*E/(e*total)*(1-decay)*after
   arm=applied-e*strain
   rateAmplitude=s*E/total
   diss=rateAmplitude**2/eta*tau/2*(1-(-2*u/tau).exp()+(0 if on else (1-decay)**2*(1-(-2*r/tau).exp())))
   work=s*s*E/(e*total)*(1-decay)+(s*s/(2*total) if on else 0)
  energy=arm**2/(2*E)+e*strain**2/2
  panels.append(dict(equilibriumModulusMPa=e/10**6,instantaneousModulusMPa=total/10**6,retardationSeconds=tau,maxwellRelaxationSeconds=eta/E,strain=strain,viscousStrain=v,armElasticStrain=arm/E,armStressMPa=arm/10**6,equilibriumStressMPa=e*strain/10**6,extensionMm=q['gaugeLengthMm']*strain,currentLengthMm=q['gaugeLengthMm']*(1+strain),storedEnergyJm3=energy,dissipatedEnergyJm3=diss,workJm3=work))
 result['panels']=panels;return result

def verify(rows):
 count=0
 def check(a,b):
  nonlocal count
  if b is None:assert a is None
  elif isinstance(b,bool):assert a is b
  else:
   v=D(str(a));assert v.is_finite();assert abs(v-b)<=max(abs(b)*D('2e-11'),D('1e-65')),(a,str(b))
  count+=1
 for row in rows:
  ref=reference(row['inputs'])
  for k,v in ref.items():
   if k!='panels':check(row[k],v)
  for p,r in zip(row['panels'],ref['panels']):
   for k,v in r.items():check(p[k],v)
   for k,tol in [('energyResidualJm3','1e-11'),('stressResidualMPa','1e-17'),('compatibilityResidual','1e-15')]:assert abs(D(str(p[k])))<=D(tol);count+=1
 return count
if __name__=='__main__':
 rows=json.load(open(sys.argv[1]));count=verify(rows);print(f'Passed {len(rows)} paired cases / {count} independent high-precision quantities and balance checks')
