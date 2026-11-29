"""Verify the real browser-downloaded report against independent exact reference quantities and tables."""
import json,sys
from html.parser import HTMLParser
from fractions import Fraction as F
from decimal import Decimal as D
from validate_mole_counting import reference,NA
from validate_mole_counting_practical import workings,entities
class Report(HTMLParser):
 def __init__(self):super().__init__();self.inputs='';self.capture=False;self.results=[];self.tables=[];self.row=None;self.cell=None;self.scripts=0;self.heading='';self.in_heading=False;self.in_code=False
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='script':self.scripts+=1;assert a.get('type')=='application/json';self.capture=a.get('id')=='mole-counting-record-inputs'
  if tag=='h4':self.heading='';self.in_heading=True
  if tag=='code':self.results.append({'heading':self.heading,'value':a['data-result'],'text':''});self.in_code=True
  if tag=='table':self.tables.append([])
  if tag=='tr':self.row=[]
  if tag=='td':self.cell={'value':a.get('data-value'),'text':''}
 def handle_data(self,data):
  if self.capture:self.inputs+=data
  if self.in_heading:self.heading+=data
  if self.in_code:self.results[-1]['text']+=data
  if self.cell is not None:self.cell['text']+=data
 def handle_endtag(self,tag):
  if tag=='script':self.capture=False
  if tag=='h4':self.in_heading=False
  if tag=='code':self.in_code=False
  if tag=='td':self.row.append(float(self.cell['value'])if self.cell['value']is not None else self.cell['text']);self.cell=None
  if tag=='tr'and self.row:self.tables[-1].append(self.row);self.row=None

def close(actual,want):
 if isinstance(want,str):assert actual==want
 else:
  target=D(want.numerator)/D(want.denominator)if isinstance(want,F)else D(want);assert abs(D(str(actual))-target)<=max(D('3e-13'),abs(target)*D('5e-11')),(actual,target)

def audit(path):
 parser=Report();html=open(path).read();parser.feed(html);r=json.loads(parser.inputs);assert parser.scripts==1;assert str(NA)in html;assert len(parser.tables)==3;pos=0;numeric=0
 for i,t in enumerate(r['trials']):
  s=reference({k:t[k]for k in['materialA','materialB','comparison','massG','amountMol','gridG','seconds']});expected=workings(t,s);seen=set()
  for _ in range(len(expected)):
   actual=parser.results[pos];pos+=1;sample,key=actual['heading'].split(': ',1);assert(sample,key)not in seen;seen.add((sample,key));want,unit=expected[sample,key];assert actual['text'].endswith(' '+unit)
   if want is None:assert actual['value']=='Undefined'
   else:close(actual['value'],want);numeric+=1
  assert seen==set(expected)
  assert parser.tables[0][i]==[i+1,t['materialA'],t['materialB'],t['comparison'],t['massG'],t['amountMol'],t['gridG'],t['seconds'],t['guideSeconds']if t['guideSeconds']is not None else'Manual',t['sequenceSeconds']if t['sequenceSeconds']is not None else'Manual',t['note']]
  for j,a in enumerate(s['samples']):
   inv=[i+1,a['reference'],entities[a['materialId']],a['molarMassGmol']]+[a[k]for k in['stockG','inFlightG','receivedG','currentAmountMol','currentEntityEstimate','currentNucleiEstimate','massResidualG']]
   obs=[i+1,a['reference']]+[a[k]if a[k]is not None else'Pending'for k in['observedGrossG','observedNetG','observedAmountMol','observedEntityEstimate','observedCountLow','observedCountHigh']]+[s['referenceEntityRatio']if s['referenceEntityRatio']is not None else'Undefined',s['observedEntityRatio']if s['observedEntityRatio']is not None else'Undefined'if s['eligible']else'Pending','Settled reference'if s['eligible']else'Not yet eligible']
   for actuals,wants in[(parser.tables[1][i*2+j],inv),(parser.tables[2][i*2+j],obs)]:
    assert len(actuals)==len(wants)
    for x,y in zip(actuals,wants):close(x,y)
 assert pos==len(parser.results);assert[len(t)for t in parser.tables]==[len(r['trials']),2*len(r['trials']),2*len(r['trials'])]
 return {'trials':len(r['trials']),'workedBlocks':pos,'numericResults':numeric,'tableRows':[len(t)for t in parser.tables]}
if __name__=='__main__':print(json.dumps(audit(sys.argv[1]),indent=2))
