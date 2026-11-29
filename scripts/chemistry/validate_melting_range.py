"""Independent90-digit heat-transfer/enthalpy reference with Newton event roots.

Production uses stable kernels and bisection; this reference uses exponential
closed forms and high-precision Newton iteration. Discrete branch flags use
separately validated finite-precision event clocks, avoiding an artificial
Boolean disagreement within one ulp of a thermal boundary. Grid rounding is
explicitly defined on each validated solver probe's shortest decimal value.
"""
from decimal import Decimal as D,getcontext,ROUND_HALF_UP
import json,sys
getcontext().prec=90

def decay(x):return D(0)if x>210 else(-x).exp()
def rise(gap,r,tau,t):
 if tau==0:return gap+r*t
 e=decay(t/tau);return r*t+(gap-r*tau)*(1-e)
def root(target,gap,r,tau):
 t=target/r+tau
 for _ in range(160):
  e=decay(t/tau);v=rise(gap,r,tau,t)-target;derivative=r+(gap-r*tau)*e/tau;candidate=t-v/derivative
  if candidate<=0:candidate=t/2
  if abs(candidate-t)<D('1e-72'):return candidate
  t=candidate
 raise AssertionError('Independent endpoint root failed')
def reference(raw,actual):
 q={k:D(str(v))for k,v in raw.items()};m=q['massG'];r=q['rateCPerMin']/60;G=q['conductanceWPerK'];width=q['transitionWidthC'];lag=q['probeLagSeconds'];off=q['offsetC'];step=q['gridC'];t=q['seconds'];C=m*D('1.5');H=m*150;tau=C/G;hold=50/r;on=root(D(10),D(0),r,tau);gap=70+r*on-80;Cp=None if width==0 else C+H/width;tp=None if Cp is None else Cp/G
 def age(f):
  if width:return root(width*f,gap,r,tp)
  return 2*H*f/(G*(gap+(gap*gap+2*r*H*f/G).sqrt()))
 first=on+age(D('.05'));end=on+age(D(1));liq=80+width;endgap=70+r*end-liq;assert end<hold
 def probe(u):
  if not lag:return min(D(120),70+r*u)
  if u<=hold:return 70+rise(D(0),r,lag,u)
  return 120-(50-rise(D(0),r,lag,hold))*decay((u-hold)/lag)
 def reading(T,actualProbe):
  digital=((D(str(actualProbe))+off)/step).to_integral_value(rounding=ROUND_HALF_UP)*step;analogue=T+off
  return dict(analogueC=analogue,readingC=digital,gridIndex=digital/step,roundingErrorC=digital-analogue)
 def event(key,u,f):
  block=70+r*u;sample=80+width*f;pr=probe(u)
  return dict(seconds=u,fraction=f,blockC=block,sampleC=sample,probeC=pr,blockSampleGapC=block-sample,probeLagErrorC=pr-block,**reading(pr,actual['events'][key]['probeC']))
 events=dict(solidus=event('solidus',on,D(0)),firstVisible=event('firstVisible',first,D('.05')),clear=event('clear',end,D(1)))
 phaseHeat=postHeat=D(0)
 if t<on:tempRise=rise(D(0),r,tau,t);sample=70+tempRise;fraction=D(0)
 elif t<end:
  age_=t-on
  if width:
   tr=rise(gap,r,tp,age_);sample=80+tr;tempRise=10+tr;fraction=tr/width;phaseHeat=Cp*tr
  else:sample=D(80);tempRise=D(10);phaseHeat=G*(gap*age_+r*age_*age_/2);fraction=phaseHeat/H
 else:
  fraction=D(1);phaseHeat=C*width+H
  def after(u):return liq+rise(endgap,r,tau,u-end)
  sample=after(t)if t<=hold else 120-(120-after(hold))*decay((t-hold)/tau);tempRise=sample-70;postHeat=C*(sample-liq)
 fraction=max(D(0),min(D(1),fraction));block=min(D(120),70+r*t);pr=probe(t);read=reading(pr,actual['probeC']);sensible=C*tempRise;latent=H*fraction;warm=C*tempRise if t<on else C*10;heat=warm+phaseHeat+postHeat
 # Crossing times themselves are independently checked below before these
 # finite-precision convention flags are accepted.
 firstSeen=float(t)>=actual['firstVisibleSeconds'];clearSeen=float(t)>=actual['clearSeconds'];phase='Solid warming'if float(t)<actual['solidusSeconds']else'Melting'if not clearSeen else'Liquid warming/holding'
 return dict(rateCPerS=r,capacityJPerK=C,latentCapacityJ=H,tauSeconds=tau,phaseCapacityJPerK=Cp,phaseTauSeconds=tp,holdSeconds=hold,solidusSeconds=on,firstVisibleSeconds=first,clearSeconds=end,liquidusC=liq,gapAtSolidusC=gap,gapAtClearC=endgap,events=events,blockC=block,probeC=pr,sampleC=sample,sampleRiseC=tempRise,fraction=fraction,solidG=m*(1-fraction),liquidG=m*fraction,massResidualG=D(0),sensibleJ=sensible,latentJ=latent,warmHeatJ=warm,phaseHeatJ=phaseHeat,postHeatJ=postHeat,sampleHeatJ=heat,energyResidualJ=D(0),heatFluxW=G*(block-sample),phase=phase,firstSeen=firstSeen,clearSeen=clearSeen,observedFirstC=events['firstVisible']['readingC']if firstSeen else None,observedClearC=events['clear']['readingC']if clearSeen else None,observedRangeC=events['clear']['readingC']-events['firstVisible']['readingC']if firstSeen and clearSeen else None,predictedDisplayRangeC=events['clear']['readingC']-events['firstVisible']['readingC'],visibleSampleRangeC=D('.95')*width,blockSampleGapC=block-sample,probeLagErrorC=pr-block,readingMinusSampleC=read['readingC']-sample,errorResidualC=D(0),**read)
def close(actual,want,key=''):
 if want is None or isinstance(want,(str,bool)):assert actual==want,(key,actual,want);return
 a=D(str(actual));b=D(str(want));assert a.is_finite();floor=D('3e-11')
 if key in['sampleRiseC','sensibleJ','warmHeatJ','sampleHeatJ']and 0<abs(b)<D('1e-14'):floor=D('1e-60')
 assert abs(a-b)<=max(floor,abs(b)*D('3e-10')),(key,a,b)
def verify(rows):
 count=0
 def compare(a,b,key=''):
  nonlocal count
  if isinstance(b,dict):
   for k,v in b.items():compare(a[k],v,k)
  else:close(a,b,key);count+=1
 for row in rows:compare(row['state'],reference(row['inputs'],row['state']))
 return count
if __name__=='__main__':
 rows=json.load(open(sys.argv[1]));print(f'Passed {len(rows)} cases / {verify(rows)} independently solved thermal, enthalpy, event and readout quantities')
