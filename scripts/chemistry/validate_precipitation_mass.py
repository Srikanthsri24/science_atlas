"""Independent phase-equilibrium quadratic plus weighed-boundary and tare accounts."""
import json,sys
from decimal import Decimal as D,getcontext,ROUND_HALF_UP
from salt_precipitation_reference import solve
from validate_salt_precipitation import validate as validate_chemistry
getcontext().prec=80
NUMERIC=['receiverMl','silverStockMl','chlorideStockMl','silverMolL','chlorideMolL','silverFraction','chlorideFraction','receiverTareG','stockHardwareG']
def reference(raw):
 q={k:D(str(raw[k]))for k in NUMERIC};c=solve(raw);delivered=c['silverDeliveredMl']+c['chlorideDeliveredMl'];remaining=c['silverStockRemainingMl']+c['chlorideStockRemainingMl'];initial=q['receiverMl']+q['silverStockMl']+q['chlorideStockMl'];receiver=q['receiverMl']+delivered;phase=c['receiverLiquidG']+c['precipitateG'];reconstructed=remaining+phase;incomplete=remaining+c['receiverLiquidG']
 def scale(boundary):
  hardware=q['receiverTareG']+(q['stockHardwareG']if boundary=='whole'else 0);initialContents=initial if boundary=='whole'else q['receiverMl'];contents=initial if boundary=='whole'else receiver;incoming=D(0)if boundary=='whole'else delivered;gross=hardware+contents;initialGross=hardware+initialContents;mode=raw['tareMode'];tare=D(0)if mode=='none'else hardware if mode=='empty'else initialGross;reading=gross if mode=='none'else contents if mode=='empty'else incoming;initialReading=initialGross if mode=='none'else initialContents if mode=='empty'else D(0)
  return dict(boundary=boundary,hardwareG=hardware,initialContentsG=initialContents,contentsG=contents,incomingG=incoming,outgoingG=D(0),changeG=incoming,grossG=gross,initialGrossG=initialGross,tareG=tare,readingG=reading,initialReadingG=initialReading,displayReadingG=reading.quantize(D('.001'),rounding=ROUND_HALF_UP),weightN=gross/1000*D('9.81'),readingConsistencyG=D(0),transferResidualG=D(0))
 whole=scale('whole');rec=scale('receiver');return dict(deliveredSolutionG=delivered,remainingStockG=remaining,receiverInitialG=q['receiverMl'],receiverContentsG=receiver,initialCompleteG=initial,receiverPhaseSumG=phase,reconstructedCompleteG=reconstructed,incompleteLiquidOnlyG=incomplete,incompleteMissingG=initial-incomplete,receiverPhaseResidualG=D(0),completeMassResidualG=D(0),omittedSolidResidualG=D(0),whole=whole,receiver=rec,selected=whole if raw['boundary']=='whole'else rec)
def verify(rows):
 total=validate_chemistry([dict(inputs=r['inputs'],state=r['state']['chemistry'])for r in rows])
 def check(actual,want,key=''):
  nonlocal total
  if isinstance(want,dict):
   for k,v in want.items():check(actual[k],v,k)
  elif isinstance(want,str):assert actual==want;total+=1
  else:
   a=D(str(actual));assert a.is_finite();tol=max(abs(want)*D('3e-12'),D('1e-12'));assert abs(a-want)<=tol,(key,str(a),str(want));total+=1
 for row in rows:
  q=row['inputs'];assert q['boundary']in ['whole','receiver']and q['tareMode']in ['none','empty','prepared']
  assert row['state']['inputs']==q
  for key,(lo,hi)in zip(NUMERIC,[(20,60),(10,50),(10,50),(0,.02),(0,.02),(0,1),(0,1),(20,100),(50,250)]):assert type(q[key])in (int,float)and lo<=q[key]<=hi
  check(row['state'],reference(q))
 return total
if __name__=='__main__':
 rows=json.load(open(sys.argv[1]));n=verify(rows);print(f'Passed {len(rows)} cases / {n} independent equilibrium, boundary, tare and instrument quantities')
