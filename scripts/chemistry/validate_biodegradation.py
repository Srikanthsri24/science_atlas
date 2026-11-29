"""Independent high-precision carbon solution; JS uses a stable convolution,
while this oracle uses Decimal exponential differences and the repeated-root limit.
Separate numerical integration checks all four ODE compartments at selected cases.
"""
import json,sys
from decimal import Decimal,getcontext
getcontext().prec=80
D=lambda x:Decimal(str(x))
def reference(q,base):
 c,t,a,f,y,d0,eta,b=[D(q[k]) for k in ['initialCarbonMg','days','activity','fragmentDay','biomassYield','turnoverDay','capture','blankMgDay']]
 assert 0<=c<=20 and 0<=t<=60 and 0<=a<=1 and 0<=f<=D('.3') and 0<=y<=D('.6') and 0<=d0<=D('.08') and D('.5')<=eta<=1 and 0<=b<=D('.2')
 k=a*D(base);d=a*d0;es=(-k*t).exp();ed=(-d*t).exp()
 convolution=t*es if k==d else (es-ed)/(d-k)
 coarse=c*(-(k+f)*t).exp();fine=c*es-coarse;substrate=c*es;consumed=c*(1-es);biomass=y*k*c*convolution;respired=consumed-biomass
 co2=respired*44/12;theoretical=c*44/12;net=eta*co2;blank=b*t;gross=net+blank
 return dict(kDay=k,dDay=d,convolutionDays=convolution,substrateMgC=substrate,coarseMgC=coarse,fineMgC=fine,consumedMgC=consumed,biomassMgC=biomass,respiredMgC=respired,co2Mg=co2,theoreticalCo2Mg=theoretical,netCapturedMg=net,blankMg=blank,grossCapturedMg=gross,uncapturedMg=(1-eta)*co2,correctedCo2Mg=co2,mineralizedPercent=None if not c else respired/c*100,apparentCapturedPercent=None if not c else eta*respired/c*100,grossPercent=None if not c else gross/theoretical*100,respirationMgCDay=(1-y)*k*substrate+d*biomass,carbonAfterMgC=c,carbonResidualMgC=D(0))
def near(actual,expected,scale=None):
 if expected is None:assert actual is None;return
 a=D(actual);assert a.is_finite()
 tolerance=abs(expected)*D('3e-11')
 if scale is not None:tolerance=max(tolerance,D(scale)*D('4e-15'))
 assert abs(a-expected)<=tolerance,(actual,str(expected),str(tolerance))
def integrate(q,base):
 # Independent RK4 of coarse/fine/biomass/respired carbon equations.
 k=float(base)*q['activity'];d=q['turnoverDay']*q['activity'];f=q['fragmentDay'];y=q['biomassYield'];n=1200;h=q['days']/n
 def rhs(v):
  coarse,fine,bio,r=v;uptake=k*(coarse+fine)
  return[-(k+f)*coarse,f*coarse-k*fine,y*uptake-d*bio,(1-y)*uptake+d*bio]
 v=[q['initialCarbonMg'],0.,0.,0.]
 for i in range(n):
  s1=rhs(v);s2=rhs([a+h*b/2 for a,b in zip(v,s1)]);s3=rhs([a+h*b/2 for a,b in zip(v,s2)]);s4=rhs([a+h*b for a,b in zip(v,s3)])
  v=[a+h*(b+2*c+2*d+e)/6 for a,b,c,d,e in zip(v,s1,s2,s3,s4)]
 return v
def check(doc,ode=True):
 fields=0;integrations=0
 for i,case in enumerate(doc['cases']):
  q=case['input'];lanes=case['output']['lanes'];assert len(lanes)==2
  if 'guideSeconds' in case:
   t=case['guideSeconds'];assert 0<=t<=180
   expected=dict(initialCarbonMg=10,days=t if t<60 else t-60 if t<120 else t-120,activity=0 if 60<=t<120 else 1,fragmentDay=.08 if t<60 else .15 if t<120 else 0,biomassYield=.4,turnoverDay=.03,capture=.9 if t<120 else .6,blankMgDay=.05 if t<120 else .15)
   assert q==expected,(t,'guide preparation provenance')
  for lane,base,id in zip(lanes,['.12','.001'],['susceptible','persistent']):
   assert lane['id']==id;expected=reference(q,base)
   for key,value in expected.items():near(lane[key],value,q['initialCarbonMg'] if key=='carbonResidualMgC' else None);fields+=1
   if ode and i%79==0:
    solution=integrate(q,base)
    for key,value in zip(['coarseMgC','fineMgC','biomassMgC','respiredMgC'],solution):
     assert abs(float(lane[key])-value)<=max(1e-10,q['initialCarbonMg']*2e-8),(i,key,value,lane[key])
    integrations+=1
 return len(doc['cases']),fields,integrations
if __name__=='__main__':
 n,f,o=check(json.load(open(sys.argv[1])));print(f'Passed {n} paired biodegradation cases / {f} independent Decimal fields / {o} independent four-pool RK4 integrations')
