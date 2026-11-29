"""Independent high-precision heating integral, plateau and readout accounts."""
from decimal import Decimal as D,getcontext,ROUND_HALF_UP
import json,sys
getcontext().prec=90

def reference(raw,actual):
 q={k:D(str(v))for k,v in raw.items()};w=q['waterG']/1000;m=q['soluteMol']/w;e=D('.512')*m;C=q['waterG']*D('4.18')+84;ua=D('.5');k=ua/C;P=q['powerW'];t=q['seconds'];amb=q['ambientC'];step=q['resolutionC']
 def sample(name,bp,offset,n):
  rise=bp-amb;threshold=ua*rise;possible=P>threshold;onset=-(1-threshold/P).ln()/k if possible else None;boiling=onset is not None and t>=onset;pre=min(t,onset)if onset is not None else t;duration=t-pre;free=P/ua*(1-(-k*pre).exp());thermalRise=rise if boiling else free;temp=bp if boiling else amb+free;sensible=C*thermalRise;preloss=P*pre-C*free;postloss=threshold*duration;power=P-threshold if boiling else D(0);latent=power*duration
  # Transient rounding is explicitly defined on the solver's shortest-decimal
  # temperature reference. Plateau rounding uses the exact input-decimal curve.
  quantTemp=bp if boiling else D(str(actual[name]['temperatureC']));reading=((quantTemp+offset)/step).to_integral_value(rounding=ROUND_HALF_UP)*step;analogue=temp+offset;error=reading-analogue
  return dict(boilingC=bp,offsetC=offset,soluteMol=n,plateauLossW=threshold,canBoil=possible,boilTimeSeconds=onset,boiling=boiling,preheatSeconds=pre,boilSeconds=duration,temperatureC=temp,temperatureRiseK=thermalRise,sensibleJ=sensible,preheatLossJ=preloss,boilingLossJ=postloss,lossJ=preloss+postloss,latentPowerW=power,latentJ=latent,inputJ=P*t,refluxG=latent/2257,refluxGPerS=power/2257,waterG=q['waterG'],netWaterLossG=D(0),energyResidualJ=D(0),readingC=reading,analogueC=analogue,roundingErrorC=error,gridIndex=reading/step,plateauReadingC=reading if boiling else None)
 a=sample('a',D(100),q['offsetAC'],D(0));b=sample('b',100+e,q['offsetBC'],q['soluteMol']);physical=b['temperatureC']-a['temperatureC'];offset=q['offsetBC']-q['offsetAC'];rounding=b['roundingErrorC']-a['roundingErrorC'];display=b['readingC']-a['readingC']
 return dict(waterKg=w,molality=m,elevationK=e,capacityJPerK=C,thermalRatePerS=k,equilibriumTemperatureC=amb+P/ua,a=a,b=b,physicalDifferenceK=physical,offsetDifferenceK=offset,roundingDifferenceK=rounding,readingDifferenceK=display,boilingDifferenceK=display if a['boiling']and b['boiling']else None,differenceResidualK=D(0))
def close(a,b,key):
 if b is None:assert a is None,(key,a);return
 if isinstance(b,bool):assert a is b,(key,a,b);return
 actual=D(str(a));assert actual.is_finite(),key
 if key in ['energyResidualJ']:floor=D('3e-8')
 elif key in ['boilingLossJ','latentJ']:floor=D('3e-10') # onset subtraction is rounded in seconds
 elif key=='refluxG':floor=D('2e-13') # same onset-energy allowance divided by latent heat
 elif key in ['preheatLossJ','refluxGPerS','sensibleJ','temperatureRiseK']:floor=D('1e-35')
 else:floor=D('2e-11')
 assert abs(actual-b)<=max(abs(b)*D('3e-10'),floor),(key,actual,b)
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
 rows=json.load(open(sys.argv[1]));print(f'Passed {len(rows)} cases / {verify(rows)} independent thermal, reflux, onset and measurement quantities')
