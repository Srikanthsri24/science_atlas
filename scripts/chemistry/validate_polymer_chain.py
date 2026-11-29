"""Independent 80-digit finite Gaussian-chain and exact conditional-mode reference."""
import json,sys
from decimal import Decimal,getcontext
getcontext().prec=80
D=lambda v:Decimal(str(v))
PI=D('3.1415926535897932384626433832795028841971693993751058209749445923078164062862089986')
KB=D('1.380649e-23')
def sin(x):
 term=x;total=x
 for j in range(1,100):
  term*=-x*x/D((2*j)*(2*j+1));total+=term
  if abs(term)<D('1e-85'):break
 return total
def cos(x):return sin(PI/2-x)
def near(actual,expected,subnormal=False):
 a=D(actual);assert a.is_finite();tol=abs(expected)*D('3e-11')
 if subnormal:tol=max(tol,D('1e-323'))
 assert abs(a-expected)<=tol,(str(a),str(expected),str(tol))
def reference(q):
 n=q['beadCount'];b,T,zeta,t,amp=[D(q[k]) for k in ['segmentNm','temperatureK','frictionKgS','elapsedNs','perturbationNm']]
 assert type(n)==int and 2<=n<=60 and D('.5')<=b<=2 and 273<=T<=333 and D('.5e-11')<=zeta<=D('5e-11') and 0<=t<=100000 and 0<=amp<=20
 bm=b*D('1e-9');ts=t*D('1e-9');energy=KB*T;spring=3*energy/bm**2;friction=n*zeta;diffusion=energy/friction
 lam=4*sin(PI/(2*n))**2;tau=zeta/(spring*lam);tau_ns=tau*D('1e9');decay=(-t/tau_ns).exp();mean=amp*decay;mean2=mean**2
 eq_re=(n-1)*b*b;eq_rg=D(n*n-1)*b*b/(6*n);delta=-2*(D(2)/n).sqrt()*cos(PI/(2*n));re=eq_re+delta**2*mean2;rg=eq_rg+mean2/n;msd=6*diffusion*D('1e9')*t
 modes=[]
 for p in range(1,n):
  ev=4*sin(p*PI/(2*n))**2;tm=zeta/(spring*ev)*D('1e9');modes.append(dict(p=p,lambda_=ev,tauNs=tm,stressTauNs=tm/2,variancePerAxisNm2=b*b/(3*ev),decay=(-t/tm).exp()))
 return dict(segmentM=bm,elapsedS=ts,thermalJ=energy,springNPerM=spring,totalFrictionKgS=friction,diffusionM2S=diffusion,diffusionNm2Ns=diffusion*D('1e9'),eigenvalue=lam,amplitudeTauS=tau,amplitudeTauNs=tau_ns,stressTauNs=tau_ns/2,decay=decay,modeMeanNm=mean,modeMeanSquareNm2=mean2,equilibriumRe2Nm2=eq_re,equilibriumRg2Nm2=eq_rg,endpointModeDifference=delta,meanRe2Nm2=re,meanRg2Nm2=rg,rmsEndNm=re.sqrt(),rmsGyrationNm=rg.sqrt(),centreMsd3DNm2=msd,centreMsd2DNm2=msd*D(2)/3,centreRms3DNm=msd.sqrt(),modes=modes)
def check(doc):
 count=0
 for c in doc['cases']:
  q=c['input'];expected=reference(q);actual=c['output']
  assert actual['inputs']==q and len(actual['modes'])==q['beadCount']-1
  for k,v in expected.items():
   if k=='modes':continue
   near(actual[k],v,k in ['decay','modeMeanNm','modeMeanSquareNm2']);count+=1
  for a,m in zip(actual['modes'],expected['modes']):
   for k,v in m.items():near(a['lambda' if k=='lambda_' else k],v,k=='decay');count+=1
  for tr in c['transitions']:
   m=expected['modes'][tr['p']-1];dt=D(tr['deltaNs']);survival=(-dt/m['tauNs']).exp();variance=m['variancePerAxisNm2']*(1-survival**2)
   for k,v in dict(decay=survival,meanNm=D(tr['previousNm'])*survival,varianceNm2=variance,standardDeviationNm=variance.sqrt()).items():near(tr[k],v,k in ['decay','meanNm']);count+=1
 return len(doc['cases']),count
if __name__=='__main__':
 n,f=check(json.load(open(sys.argv[1])));print(f'Passed {n} Gaussian-chain cases / {f} independent80digit state, finite-mode and exact-transition fields')
