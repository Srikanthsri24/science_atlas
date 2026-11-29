"""Independent practical quantities/units and observation table verification."""
import json,sys,copy
from decimal import Decimal as D
from fractions import Fraction as F
from validate_mole_counting import reference,M
entities={'copper':'atoms','carbon':'atoms','water':'molecules','salt':'formula units'}
def workings(q,s):
 w={}
 def put(sample,key,value,unit):w[sample,key]=(value,unit)
 for a in s['samples']:
  i=a['reference']
  for key,field,unit in [('Declared molar-mass reference','molarMassGmol','g mol⁻¹'),('Prepared source mass','sourceMassG','g'),('Source amount','sourceAmountMol','mol'),('Source specified-entity estimate','sourceEntityEstimate','1'),('Mass remaining in stock','stockG','g'),('Mass in flight','inFlightG','g'),('Received mass inventory','receivedG','g'),('Transfer material check','massResidualG','g'),('Current received amount','currentAmountMol','mol'),('Current specified-entity estimate','currentEntityEstimate','1'),('Current constituent-nuclei estimate','currentNucleiEstimate','1')]:put(i,key,a[field],unit)
  for c in a['constituents']:put(i,f'Current {c["label"]} estimate',c['currentCountEstimate'],'1')
  put(i,'Current gross inventory',a['grossInventoryG'],'g');put(i,'Current readout index',a['readIndex'],'1');put(i,'Current quantized gross prediction',a['roundedGrossPredictionG'],'g')
  if s['eligible']:
   for key,field,unit in [('Observed net sample mass','observedNetG','g'),('Amount inferred from readout','observedAmountMol','mol'),('Entity estimate inferred from readout','observedEntityEstimate','1'),('Lower readout-cell count','observedCountLow','1'),('Upper readout-cell count','observedCountHigh','1')]:put(i,key,a[field],unit)
   for c in a['constituents']:put(i,f'Readout {c["label"]} estimate',c['observedCountEstimate'],'1')
 put('Comparison','Reference specified-entity ratio',s['referenceEntityRatio'],'1')
 if s['eligible']:put('Comparison','Readout specified-entity ratio',s['observedEntityRatio'],'1')
 return w

def close(actual,v):
 if v is None:assert actual is None
 elif isinstance(v,str):assert actual==v
 else:
  target=D(v.numerator)/D(v.denominator)if isinstance(v,F)else D(v);x=D(str(actual));assert x.is_finite();assert abs(x-target)<=max(D('3e-13'),abs(target)*D('5e-11')),(x,target)

def verify(row):
 q=row['inputs'];s=reference(q);expected=workings(q,s);seen=set()
 for w in row['workings']:
  key=(w['sample'],w['key']);assert key not in seen;seen.add(key);value,unit=expected[key];assert w['unit']==unit;assert w['formula']and w['substitution'];close(w['result'],value)
 assert seen==set(expected)
 tables=row['tables'];assert len(tables)==3;assert tables[0]['rows']==[[1,q['materialA'],q['materialB'],q['comparison'],q['massG'],q['amountMol'],q['gridG'],q['seconds'],'Manual','Manual','']]
 assert len(tables[1]['rows'])==len(tables[2]['rows'])==2
 for i,a in enumerate(s['samples']):
  inventory=[1,a['reference'],entities[a['materialId']],a['molarMassGmol']]+[a[k]for k in['stockG','inFlightG','receivedG','currentAmountMol','currentEntityEstimate','currentNucleiEstimate','massResidualG']]
  observed=[1,a['reference']]+[a[k]if a[k]is not None else'Pending'for k in['observedGrossG','observedNetG','observedAmountMol','observedEntityEstimate','observedCountLow','observedCountHigh']]+[s['referenceEntityRatio']if s['referenceEntityRatio']is not None else'Undefined',s['observedEntityRatio']if s['observedEntityRatio']is not None else'Undefined'if s['eligible']else'Pending','Settled reference'if s['eligible']else'Not yet eligible']
  for actual,want in [(tables[1]['rows'][i],inventory),(tables[2]['rows'][i],observed)]:
   assert len(actual)==len(want)
   for x,y in zip(actual,want):close(x,y)
 return len(seen)
if __name__=='__main__':
 rows=json.load(open(sys.argv[1]));n=sum(verify(r)for r in rows);mutations=0
 for row in rows[::79]:
  for mode in['result','unit','table']:
   bad=copy.deepcopy(row)
   if mode=='result':bad['workings'][0]['result']+=1
   elif mode=='unit':bad['workings'][0]['unit']='mol'
   else:bad['tables'][2]['rows'][0][2]=999
   try:verify(bad)
   except AssertionError:mutations+=1
   else:raise AssertionError('Corrupt practical export escaped')
 print(f'Passed {len(rows)} practical sets / {n} independent worked results and all observation tables; rejected {mutations} corrupted results, units and rows')
