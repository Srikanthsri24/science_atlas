"""Independent worked-result verification against exact element-share/readout-cell reference."""
import json,sys,copy
from decimal import Decimal as D
from fractions import Fraction as F
from validate_fixed_ratio import reference,Cu,O,M,MW,H

def expected(q,a):
 x={
 'Initial cooled gross inventory':a['initialGrossG'],'Initial readout index':a['initialIndex'],'Initial quantized readout':a['initialReadG'],'Predicted cooled endpoint residue':a['predictedFinalResidueG'],'Predicted final readout index':a['predictedFinalIndex'],'Predicted final quantized readout':a['predictedFinalReadG'],'Current trap readout index':a['trapIndex'],'Current trap quantized readout':a['trapReadG'],
 'Initial oxide amount':a['initialOxideMol'],'Current reaction extent':a['extentMol'],
 'Current copper inventory':a['copperG'],'Current unreacted oxide':a['unreactedOxideG'],
 'Current oxygen removed':a['oxygenRemovedG'],'Hydrogen consumed':a['hydrogenConsumedG'],
 'Water produced':a['waterProducedG'],'Water collected':a['waterCollectedG'],
 'Water inventory check':F(0),'Reaction material check':F(0),'Reference Cu:O mass ratio':Cu/O}
 if q['seconds']>=195:x.update({
 'Recorded residue':a['observedResidueG'],'Recorded oxygen loss':a['observedOxygenLossG'],
 'Apparent ratio; Cu-only inference requires complete reduction':a['observedApparentRatio'],
 'Correlated readout lower bound':a['observedRatioLow'],'Correlated readout upper bound':a['observedRatioHigh'],
 'Oxygen estimate from collected-water reading':a['observedTrapOxygenEstimateG'],
 'Capture-corrected oxygen estimate':a['captureCorrectedTrapOxygenG']})
 return x

def verify(row):
 state=reference(row['inputs']);want={(a['id'],k):v for a in state['samples']for k,v in expected(row['inputs'],a).items()};seen=set()
 for w in row['workings']:
  key=(w['sample'],w['key']);assert key not in seen;seen.add(key);v=want[key]
  assert isinstance(w['formula'],str)and w['formula'];assert isinstance(w['substitution'],str)and w['substitution'];assert w['unit']==('mol'if w['key']in['Initial oxide amount','Current reaction extent']else'1'if 'index'in w['key']or 'ratio'in w['key'].lower()or w['key'].startswith('Correlated')else'g')
  if v is None:assert w['result']is None,key
  else:
   actual=D(str(w['result']));target=D(v.numerator)/D(v.denominator);assert actual.is_finite();assert abs(actual-target)<=max(D('3e-13'),abs(target)*D('5e-11')),(key,actual,target)
 assert seen==set(want)
 tables=row['tables'];assert len(tables)==3;assert len(tables[0]['rows'])==1
 q=row['inputs'];assert tables[0]['rows'][0]==[1,q['massAG'],q['massBG'],q['completionB'],q['captureFraction'],q['gridG'],q['seconds'],'Manual','Manual','']
 assert len(tables[1]['rows'])==len(tables[2]['rows'])==2
 for i,a in enumerate(state['samples']):
  observed=[1,a['id'],a['initialReadG'],a['finalObservedG']if a['finalObservedG']is not None else'Pending',a['observedResidueG']if a['observedResidueG']is not None else'Pending',a['observedOxygenLossG']if a['observedOxygenLossG']is not None else'Pending',a['observedApparentRatio']if a['observedApparentRatio']is not None else'Undefined',a['observedRatioLow']if a['observedRatioLow']is not None else'Pending','Unbounded'if a['ratioUpperUnbounded']else a['observedRatioHigh']if a['observedRatioHigh']is not None else'Pending','Eligible'if a['observedCompositionEligible']else'Not eligible',a['interpretation']]
  inventories=[1,a['id']]+[a[k]for k in ['copperG','unreactedOxideG','oxygenRemovedG','hydrogenConsumedG','waterProducedG','waterCollectedG','waterInFlightG','waterEscapedG','massResidualG']]
  for actuals,expected_values in [(tables[1]['rows'][i],observed),(tables[2]['rows'][i],inventories)]:
   assert len(actuals)==len(expected_values)
   for actual,v in zip(actuals,expected_values):
    if isinstance(v,str):assert actual==v
    else:
     target=D(v.numerator)/D(v.denominator)if isinstance(v,F)else D(v)
     assert abs(D(str(actual))-target)<=max(D('3e-13'),abs(target)*D('5e-11'))
 return len(seen)
if __name__=='__main__':
 rows=json.load(open(sys.argv[1]));n=sum(verify(row)for row in rows);mutations=0
 for row in rows[::23]:
  for i in [0,len(row['workings'])-1]:
   bad=copy.deepcopy(row);w=bad['workings'][i];w['result']=1 if w['result']is None else w['result']+1
   try:verify(bad)
   except AssertionError:mutations+=1
   else:raise AssertionError('Corrupt result escaped audit')
 for row in rows[::97]:
  for table_index in range(3):
   bad=copy.deepcopy(row);bad['tables'][table_index]['rows'][0][0]=99
   try:verify(bad)
   except AssertionError:mutations+=1
   else:raise AssertionError('Corrupt observation table escaped audit')
  bad=copy.deepcopy(row);bad['workings'][0]['unit']='mol'
  try:verify(bad)
  except AssertionError:mutations+=1
  else:raise AssertionError('Wrong unit escaped audit')
 print(f'Passed {len(rows)} practical sets / {n} independent worked results; rejected {mutations} corrupted result exports')
