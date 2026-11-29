"""Independent80digit analytical energy/finite-inventory reference.
Direct exponential/logarithm formulae and energy differences; no JS loss kernel.
Only zero residuals use an energy-scaled binary64 roundoff allowance."""
import json,sys
from pathlib import Path
from decimal import Decimal as D,getcontext
getcontext().prec=80
C=D('.02');H=D('.002');TH=D(4);RATE=D('.00001');HEAT=D(802292);ETA=D('.1');AMBIENT=D('298.15')
def validate_inputs(q):
 for key,upper in [('fuelMmol',2),('oxygenMmol',4),('initialRiseK',400)]:
  v=q[key];assert type(v)in[int,float]and D(str(v)).is_finite()and 0<=v<=upper
 assert isinstance(q['history'],list)and len(q['history'])<=32
 for r in q['history']:
  assert type(r['fuelGate'])is bool and type(r['oxygenGate'])is bool
  for key,upper in [('seconds',120),('ignitionW',2),('coolingWk',.02)]:
   v=r[key];assert type(v)in[int,float]and D(str(v)).is_finite()and 0<=v<=upper
 assert sum(D(str(r['seconds']))for r in q['history'])<=600
def near(a,b):
 a,b=D(str(a)),D(b);assert abs(a-b)<=abs(b)*D('8e-12'),(str(a),str(b))
def reference(q):
 validate_inputs(q)
 fuel0=D(str(q['fuelMmol']))/1000;oxygen0=D(str(q['oxygenMmol']))/1000;energy0=C*D(str(q['initialRiseK']));fuel,oxygen,energy=fuel0,oxygen0,energy0
 elapsed=burned=ignition=chemical=retained=exported=loss=D(0);intervals=[]
 def eligible(r):return r['fuelGate']and r['oxygenGate']and fuel>0 and oxygen>0
 def burning(r):return eligible(r)and(energy>TH or energy==TH and D(str(r['ignitionW']))+ETA*HEAT*RATE>=(H+D(str(r['coolingWk'])))/C*TH)
 for seg,r in enumerate(q['history']):
  remaining=D(str(r['seconds']));power0=D(str(r['ignitionW']));decay=(H+D(str(r['coolingWk'])))/C
  while remaining>0:
   on=burning(r);rate=RATE if on else D(0);power=power0+ETA*HEAT*rate;equilibrium=power/decay;dt=remaining;event='segment end'
   exhaustion=min(fuel/rate,oxygen/(2*rate))if on else D('Infinity')
   if exhaustion<=dt:dt=exhaustion;event='stock exhausted'
   if on and equilibrium<TH and energy>TH:
    crossing=((energy-equilibrium)/(TH-equilibrium)).ln()/decay
    if crossing<dt:dt=crossing;event='thermal extinction'
   elif not on and eligible(r)and energy<TH and equilibrium>TH:
    crossing=((equilibrium-energy)/(equilibrium-TH)).ln()/decay
    if crossing<dt:dt=crossing;event='thermal ignition'
   assert dt>0
   start=energy;energy=equilibrium+(start-equilibrium)*(-decay*dt).exp();lost=power*dt+start-energy
   if event in ['thermal ignition','thermal extinction']:energy=TH
   reacted=min(fuel,oxygen/2)if event=='stock exhausted'else min(fuel,oxygen/2,rate*dt)
   fuel-=reacted;oxygen-=2*reacted;released=HEAT*reacted;kept=ETA*released;unretained=(1-ETA)*released;spark=power0*dt
   intervals.append(dict(segment=seg,startS=elapsed,endS=elapsed+dt,durationS=dt,burning=on,reactionMol=reacted,initialBodyJ=start,finalBodyJ=energy,ignitionJ=spark,chemicalJ=released,retainedJ=kept,exportedJ=unretained,lossJ=lost,fuelRemainingMol=fuel,oxygenRemainingMol=oxygen,event=event))
   elapsed+=dt;remaining-=dt;burned+=reacted;ignition+=spark;chemical+=released;retained+=kept;exported+=unretained;loss+=lost
 current=q['history'][-1]if q['history']else dict(fuelGate=True,oxygenGate=True,ignitionW=0,coolingWk=0)
 on=burning(current)
 return dict(initialFuelMol=fuel0,initialOxygenMol=oxygen0,initialBodyJ=energy0,thresholdJ=TH,elapsedS=elapsed,bodyJ=energy,bodyK=AMBIENT+energy/C,fuelRemainingMol=fuel,oxygenRemainingMol=oxygen,burnedMol=burned,carbonDioxideMol=burned,waterVapourMol=2*burned,carbonInitialMol=fuel0,carbonFinalMol=fuel+burned,hydrogenInitialMol=4*fuel0,hydrogenFinalMol=4*fuel+4*burned,oxygenInitialMol=2*oxygen0,oxygenFinalMol=2*oxygen+4*burned,ignitionJ=ignition,chemicalJ=chemical,retainedJ=retained,exportedJ=exported,lossJ=loss,energyInputJ=energy0+ignition+chemical,energyAccountedJ=energy+loss+exported,energyResidualJ=D(0),burning=on,reactionMolS=RATE if on else D(0),referencePowerW=HEAT*RATE if on else D(0),intervals=intervals)
def validate(payload):
 count=0
 for case in payload['cases']:
  q,s=case['inputs'],case['state'];assert s['inputs']==q;expected=reference(q)
  for key,value in expected.items():
   if key=='intervals':
    assert len(s[key])==len(value)
    for actual,wanted in zip(s[key],value):
     for k,v in wanted.items():
      if isinstance(v,(bool,str,int)):assert actual[k]==v,(k,actual[k],v)
      else:near(actual[k],v)
      count+=1
   elif key=='burning':assert s[key]==value
   elif key=='energyResidualJ':assert abs(D(str(s[key])))<=max(D('1e-30'),abs(expected['energyInputJ'])*D('8e-15'))
   else:near(s[key],value)
   count+=1
  if 'guideSeconds'in case:
   t=D(str(case['guideSeconds']));schedule=[(20,40,True,True,1,0),(40,70,True,True,0,0),(70,90,False,True,0,0),(90,110,True,True,1,0),(110,130,True,False,0,0),(130,150,True,True,1,0),(150,170,True,True,0,.02)]
   h=[dict(seconds=float(min(t,D(end))-start),fuelGate=f,oxygenGate=o,ignitionW=i,coolingWk=c)for start,end,f,o,i,c in schedule if t>start];assert q['history']==h
 return {'cases':len(payload['cases']),'fields':count}
if __name__=='__main__':print('PASS',json.dumps(validate(json.loads(Path(sys.argv[1]if len(sys.argv)>1 else'reports/chemistry-expansion/CL-0127/core-reference-fixtures.json').read_text()))))
