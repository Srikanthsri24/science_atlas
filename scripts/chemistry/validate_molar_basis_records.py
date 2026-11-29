"""Check practical arithmetic and table cells against independent formula grammar/Fractions."""
import json,sys
from decimal import Decimal as D
from fractions import Fraction as F
from validate_molar_basis import reference,M,ATOMS,COEFFICIENTS,MW,TARE

def close(actual,want,label):
 if want is None:
  assert actual is None,(label,actual,want)
 elif isinstance(want,(str,bool)):
  assert actual==want,(label,actual,want)
 else:
  x=D(str(actual)); y=D(want.numerator)/D(want.denominator) if isinstance(want,F) else D(want)
  assert x.is_finite() and abs(x-y)<=max(D('3e-12'),abs(y)*D('5e-11')),(label,x,y)

def audit(row):
 q=row['inputs'];s=reference(q);p=F(str(q['purity']));g=F(str(q['gridG']));mass=F(str(q['massG']));target=F(str(q['targetMol']));key=q['specimen'];assumed=q['assumedForm']
 expected={
 'Complete molar mass':M[key],'Assumed complete molar mass':M[assumed],
 'Known target fraction as a percentage':100*p,'Stock mass':s['stockG'],'Mass in flight':s['inFlightG'],
 'Received specimen mass':s['receivedG'],'Received mass in milligrams':1000*s['receivedG'],
 'Target-component mass':s['targetComponentG'],'Unspecified impurity mass':s['unspecifiedImpurityG'],
 'Reference target amount':s['referenceAmountMol'],'Current gross inventory':s['grossInventoryG'],
 'Current readout index':s['readIndex'],'Quantized gross prediction':s['grossReadPredictionG'],
 'Required specimen mass':s['requiredSpecimenG'],'Nearest-grid net mass prediction':s['requiredRoundedNetPredictionG'],
 'Nearest-grid amount prediction':s['requiredRoundedAmountPredictionMol'],'Nearest-grid target residual':s['requiredAmountResidualPredictionMol']}
 if key=='pentahydrate':expected.update({'Crystal-water molar contribution':5*MW,'Crystal-water mass inventory':s['crystalWaterInventoryG'],'Formula-core mass inventory':s['formulaCoreInventoryG']})
 if s['eligible']:
  expected.update({'Net specimen mass':s['observedNetG'],'Target mass from readout':s['observedTargetG'],'Correct amount from readout':s['observedCorrectAmountMol'],'Equivalent milligram calculation':s['observedCorrectAmountMol'],'Amount under selected assumptions':s['observedAssumedAmountMol'],'Basis bias':s['observedBasisBiasMol'],'Relative basis bias':None if s['observedBasisRelativeBias'] is None else 100*s['observedBasisRelativeBias'],'Quantization bias':s['observedQuantizationBiasMol'],'Correct amount lower cell bound':s['observedCorrectLowMol'],'Correct amount upper cell bound':s['observedCorrectHighMol']})
 seen=set();checked=0
 for w in row['workings']:
  if w['key'].endswith(' molar contribution') and w['key'].split()[0] in ATOMS:
   element=w['key'].split()[0];basis=assumed if w['group']=='Assumed formula' else key;want=COEFFICIENTS[basis][element]*ATOMS[element]
  elif w['key'].endswith(' mass equivalent'):
   element=w['key'].split()[0];want=s['targetComponentG']*COEFFICIENTS[key][element]*ATOMS[element]/M[key]
  else:
   assert w['key'] in expected,w['key'];want=expected[w['key']];seen.add(w['key'])
  close(w['result'],want,w['key']);assert w['formula'] and w['substitution'] and w['unit'];checked+=1
 assert seen==set(expected),(seen^set(expected))
 tables=row['tables'];assert len(tables)==4
 expected_rows=[
 [1,key,assumed,mass,p,'Yes' if q['applyPurity'] else 'Ignored',g,F(str(q['seconds'])),'Manual','Manual','Reference case'],
 [1,*[s[k] for k in ['stockG','inFlightG','receivedG','targetComponentG','unspecifiedImpurityG','crystalWaterInventoryG','formulaCoreInventoryG','referenceAmountMol']],M[key],M[assumed]],
 [1,*[s[k] if s[k] is not None else 'Pending' for k in ['observedGrossG','observedNetG','observedTargetG','observedCorrectAmountMol','observedAssumedAmountMol','observedBasisBiasMol']], 'Pending' if not s['eligible'] else 'Undefined' if s['observedBasisRelativeBias'] is None else 100*s['observedBasisRelativeBias'],*[s[k] if s[k] is not None else 'Pending' for k in ['observedQuantizationBiasMol','observedCorrectLowMol','observedCorrectHighMol']], 'Yes' if key==assumed else 'No','Yes' if q['applyPurity'] or p==1 else 'No','Settled' if s['eligible'] else 'Not yet eligible'],
 [1,target,s['requiredSpecimenG'] if s['requiredSpecimenG'] is not None else 'Impossible',*[s[k] if s[k] is not None else 'Undefined' for k in ['requiredRoundedNetPredictionG','requiredRoundedAmountPredictionMol','requiredAmountResidualPredictionMol']], 'Yes' if s['requiredWithinRange'] else 'No','Yes' if s['requiredResolvable'] else 'No']]
 for table,want in zip(tables,expected_rows):
  assert len(table['rows'])==1 and len(table['headers'])==len(want) and len(table['rows'][0])==len(want)
  for actual,value in zip(table['rows'][0],want):close(actual,value,table['title']);checked+=1
 return checked

if __name__=='__main__':
 rows=json.load(open(sys.argv[1]));n=sum(audit(row) for row in rows)
 print(f'Passed {len(rows)} practical cases / {n} independently reconstructed worked results and observation cells')
