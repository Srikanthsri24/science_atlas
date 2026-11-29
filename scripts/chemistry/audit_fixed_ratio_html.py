"""Audit the real downloaded report against an independent exact reference, without re-rendering it."""
import json,sys
from html.parser import HTMLParser
from decimal import Decimal as D
from fractions import Fraction as F
from validate_fixed_ratio import reference
from validate_fixed_ratio_practical import expected
class Report(HTMLParser):
 def __init__(self):super().__init__();self.inputs='';self.capture=False;self.results=[];self.tables=[];self.row=None;self.cell=None;self.script_count=0
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='script':
   self.script_count+=1;assert a.get('type')=='application/json';self.capture=a.get('id')=='fixed-ratio-record-inputs'
  if tag=='code':self.results.append(a['data-result'])
  if tag=='table':self.tables.append([])
  if tag=='tr':self.row=[]
  if tag=='td':self.cell={'value':a.get('data-value'),'text':''}
 def handle_data(self,data):
  if self.capture:self.inputs+=data
  if self.cell is not None:self.cell['text']+=data
 def handle_endtag(self,tag):
  if tag=='script':self.capture=False
  if tag=='td':self.row.append(float(self.cell['value'])if self.cell['value']is not None else self.cell['text']);self.cell=None
  if tag=='tr'and self.row:self.tables[-1].append(self.row);self.row=None
p=Report();p.feed(open(sys.argv[1]).read());record=json.loads(p.inputs);assert p.script_count==1;assert len(p.tables)==3;n=0;pos=0
for i,t in enumerate(record['trials']):
 s=reference({k:t[k]for k in ['massAG','massBG','completionB','captureFraction','gridG','seconds']})
 assert p.tables[0][i]==[i+1,t['massAG'],t['massBG'],t['completionB'],t['captureFraction'],t['gridG'],t['seconds'],t['guideSeconds']if t['guideSeconds']is not None else'Manual',t['sequenceSeconds']if t['sequenceSeconds']is not None else'Manual',t['note']]
 for j,a in enumerate(s['samples']):
  for key,want in expected(t,a).items():
   actual=p.results[pos];pos+=1
   if want is None:assert actual=='Undefined'
   else:
    target=D(want.numerator)/D(want.denominator);assert abs(D(actual)-target)<=max(D('3e-13'),abs(target)*D('5e-11')),(i,key,actual,target);n+=1
  row=p.tables[1][i*2+j];assert row[0:2]==[i+1,a['id']];assert row[9]==('Eligible'if a['observedCompositionEligible']else'Not eligible');assert row[10]==a['interpretation']
  values=[a['initialReadG'],a['finalObservedG']if a['finalObservedG']is not None else'Pending',a['observedResidueG']if a['observedResidueG']is not None else'Pending',a['observedOxygenLossG']if a['observedOxygenLossG']is not None else'Pending',a['observedApparentRatio']if a['observedApparentRatio']is not None else'Undefined',a['observedRatioLow']if a['observedRatioLow']is not None else'Pending','Unbounded'if a['ratioUpperUnbounded']else a['observedRatioHigh']if a['observedRatioHigh']is not None else'Pending']
  for actual,v in zip(row[2:9],values):
   if isinstance(v,str):assert actual==v
   else:
    target=float(v);assert abs(actual-target)<=max(1e-7,abs(target)*6e-8),(i,actual,target)
  inv=p.tables[2][i*2+j];assert inv[:2]==[i+1,a['id']]
  for actual,k in zip(inv[2:],['copperG','unreactedOxideG','oxygenRemovedG','hydrogenConsumedG','waterProducedG','waterCollectedG','waterInFlightG','waterEscapedG','massResidualG']):
   target=float(a[k]);assert abs(actual-target)<=max(1e-7,abs(target)*6e-8),(i,k,actual,target)
assert pos==len(p.results);assert len(p.tables[0])==len(record['trials']);assert len(p.tables[1])==len(p.tables[2])==2*len(record['trials'])
print(f'Passed actual browser report: {len(record["trials"])} trials, {len(p.results)} worked blocks ({n} numeric results), table rows {[len(t)for t in p.tables]}; safe recoverable input data')
