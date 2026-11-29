"""Independent 80-digit mass/marker compartment and assay-concentration oracle."""
from decimal import Decimal as D,getcontext
import json,sys
getcontext().prec=80
METHODS=['screen','carbon','disinfect','distill'];FIELDS=['waterMl','suspendedMg','saltMg','dyeMg','activeEq','inactiveEq']
def reference(raw):
 q={k:D(v)for k,v in raw.items()};V=q['volumeMl'];p=q['progress'];N=q['activeMarkerEq'];results=[]
 for method in METHODS:
  feed=dict(zip(FIELDS,[V,q['suspendedMg'],q['saltMg'],q['dyeMg'],N,D(0)]));main={k:D(0)for k in FIELDS};out=main.copy();retained={'suspendedMg':D(0),'dyeMg':D(0)};dose=q['fullLogReduction']*p if method in ['disinfect','distill']else D(0)
  if method in ['screen','carbon']:
   main={k:v*(1-p)for k,v in feed.items()};out={k:v*p for k,v in feed.items()}
   if method=='screen':retained['suspendedMg']=out['suspendedMg']*q['screenCapture']
   else:retained['dyeMg']=min(q['carbonCapacityMg'],out['dyeMg'])
   for k,v in retained.items():out[k]-=v
  else:
   main=feed.copy();survival=D(10)**(-dose);main['activeEq']=N*survival;main['inactiveEq']=N*(1-survival)
   if method=='distill':out['waterMl']=V*q['distillRecovery']*p;main['waterMl']-=out['waterMl']
  assay=main if method=='disinfect'else out
  def concentrations(pool):
   v=pool['waterMl'];return{key:(pool[field]/v*factor if v else None)for key,field,factor in [('suspendedMgL','suspendedMg',D(1000)),('saltMgL','saltMg',D(1000)),('dyeMgL','dyeMg',D(1000)),('activeEqMl','activeEq',D(1)),('inactiveEqMl','inactiveEq',D(1))]}
  transfer=method!='disinfect' and 0<p<1 and (method!='distill' or q['distillRecovery']>0)
  exact_load=D(str(raw['dyeMg']))*D(str(raw['progress']));exact_capacity=D(str(raw['carbonCapacityMg']))
  outlet=None if not transfer else D(0) if method=='distill' or method=='carbon' and exact_load<exact_capacity else q['dyeMg']/V*1000
  results.append(dict(transferActive=transfer,outletDyeMgL=outlet,method=method,main=main,product=out,retained=retained,assay=assay,assayLocation='batch'if method=='disinfect'else'collector',concentrations=concentrations(assay),mainConcentrations=concentrations(main),appliedLogReduction=dose,collectedFraction=out['waterMl']/V,latentEnergyJ=out['waterMl']*D('2256.4')if method=='distill'else D(0),carbonBreakthroughFraction=q['carbonCapacityMg']/q['dyeMg']if method=='carbon'and q['dyeMg']else None,carbonCapacityUse=retained['dyeMg']/q['carbonCapacityMg']if method=='carbon'and q['carbonCapacityMg']else None))
 return results

def verify(rows):
 count=0
 def check(a,b,scale=D(1),field=""):
  nonlocal count
  if b is None:assert a is None
  elif isinstance(b,bool):assert a is b
  elif isinstance(b,str):assert a==b
  elif isinstance(b,dict):
   assert set(a)==set(b)
   for k,v in b.items():check(a[k],v,scales.get(k,D(1)),k)
   return
  else:
   v=D(str(a));assert v.is_finite()
   if b==0:assert v==0,(field,str(a),'expected exact zero')
   else:assert abs(v-b)<=max(abs(b)*D('3e-11'),scale*D('8e-15'),D('1e-65')),(field,str(a),str(b))
  count+=1
 for row in rows:
  q=row['inputs'];assert row['comparisonAliquots']==4;check(row['totalComparedWaterMl'],D(q['volumeMl'])*4)
  ref=reference(q);assert len(row['branches'])==4
  scales={k:max(D(1),D(q[inp])) for k,inp in [('waterMl','volumeMl'),('suspendedMg','suspendedMg'),('saltMg','saltMg'),('dyeMg','dyeMg'),('activeEq','activeMarkerEq'),('inactiveEq','activeMarkerEq')]}
  for key,inp in [('suspendedMgL','suspendedMg'),('saltMgL','saltMg'),('dyeMgL','dyeMg')]:scales[key]=max(D(1),D(q[inp])/D(q['volumeMl'])*5000)
  for key in ['activeEqMl','inactiveEqMl']:scales[key]=max(D(1),D(q['activeMarkerEq'])/D(q['volumeMl'])*5)
  scales['outletDyeMgL']=max(D(1),D(q['dyeMg'])/D(q['volumeMl'])*1000)
  scales['latentEnergyJ']=D(q['volumeMl'])*D('2256.4')
  scales['appliedLogReduction']=max(D(1),D(q['fullLogReduction']))
  for actual,expected in zip(row['branches'],ref):
   for k,v in expected.items():check(actual[k],v,scales.get(k,D(1)),k)
   for key,initial in [('waterResidualMl','volumeMl'),('suspendedResidualMg','suspendedMg'),('saltResidualMg','saltMg'),('dyeResidualMg','dyeMg'),('markerResidualEq','activeMarkerEq')]:
    assert abs(D(str(actual[key])))<=max(D(1),D(q[initial]))*D('3e-15'),(key,actual[key]);count+=1
 return count
if __name__=='__main__':
 rows=json.load(open(sys.argv[1]));n=verify(rows);print(f'Passed {len(rows)} independent four-method cases / {n} high-precision quantities, nulls and balances')
