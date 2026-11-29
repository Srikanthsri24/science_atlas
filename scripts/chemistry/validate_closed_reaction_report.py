"""Audit standalone observation tables and substitutions using independent species balances."""
from html.parser import HTMLParser
from decimal import Decimal as D
import json,sys
from validate_closed_reaction import reference
from validate_closed_reaction_record import verify
class Report(HTMLParser):
 def __init__(self,text):
  super().__init__();self.tables=[];self.row=None;self.cell=None;self.article=None;self.articles=[];self.capture=None;self.script=False;self.scripts=0;self.payload='';self.feed(text)
 def handle_starttag(self,tag,attrs):
  a=dict(attrs);assert tag not in ('img','iframe','object'),tag
  if tag=='table':self.tables.append([])
  if tag=='tr':self.row=[]
  if tag in ('td','th'):self.cell={'text':'','value':a.get('data-value')}
  if tag=='article':self.article={}
  if self.article is not None and tag in ('h4','p','code'):self.capture=tag;self.article[tag]=''
  if self.article is not None and tag=='code':self.article['result']=a.get('data-result')
  if tag=='script':assert a=={'type':'application/json','id':'closed-reaction-record-inputs'};self.scripts+=1;self.script=True
 def handle_endtag(self,tag):
  if tag in ('td','th'):self.row.append(self.cell);self.cell=None
  if tag=='tr':self.tables[-1].append(self.row);self.row=None
  if tag=='article':self.articles.append(self.article);self.article=None
  if tag==self.capture:self.capture=None
  if tag=='script':self.script=False
 def handle_data(self,t):
  if self.cell is not None:self.cell['text']+=t
  if self.capture and self.article is not None:self.article[self.capture]+=t
  if self.script:self.payload+=t
KEYS=['bicarbonateG','acidMl','acidM','temperatureK','gasVolumeMl','transferSeconds','seconds']
def cell(a,b):
 if b is None:b='Undefined'
 if isinstance(b,str):assert a=={'text':b,'value':None},(a,b);return
 b=D(str(b));actual=D(a['value']);assert abs(actual-b)<=max(D('3e-13'),abs(b)*D('5e-11')),(a,b)
 shown=D(a['text']);assert abs(shown-b)<=max(D('3e-13'),abs(b)*D('5.1e-8')),(a,b)
def check(path):
 p=Report(open(path).read());assert p.scripts==1;r=json.loads(p.payload);assert len(p.tables)==3;n=len(r['trials']);assert all(len(t)==n+1 for t in p.tables);count=0
 for i,t in enumerate(r['trials']):
  q={k:t[k]for k in KEYS};s=reference(q)
  wants=[[i+1,t['bicarbonateG'],t['acidM'],t['acidMl'],t['temperatureK'],t['gasVolumeMl'],t['transferSeconds'],t['seconds'],t['guideSeconds']if t['guideSeconds']is not None else'Manual',t['sequenceSeconds']if t['sequenceSeconds']is not None else'Manual',t['note']],
  [i+1,s['phase'],s['limiting'],s['cupG'],s['inFlightG'],s['arrivedUnreactedG'],s['acidRemainingG'],s['saltG'],s['formedWaterG'],s['co2G'],s['extentMol'],'Yes'if s['arrivalComplete']else'Not yet'],
  [i+1,s['initialGrossG'],s['currentGrossG'],s['massResidualG'],s['condensedG'],s['gasG'],s['carrierGasG'],s['co2PressureKPa'],s['totalPressureKPa'],s['convertedFraction']]]
  for table,want in zip(p.tables,wants):
   row=table[i+1];assert len(row)==len(want)
   for a,b in zip(row,want):cell(a,b)
  articles=p.articles[i*35:(i+1)*35];assert len(articles)==35;workings=[]
  for a in articles:workings.append(dict(key=a['h4'],formula=a['p'],substitution=a['code'].split(' = ',1)[0],result=None if a['result']=='Undefined'else float(a['result']),unit=a['code'].rsplit(' ',1)[-1]))
  count+=verify([dict(inputs=q,workings=workings)])
 assert len(p.articles)==35*n
 return n,count
if __name__=='__main__':
 n,c=check(sys.argv[1]);print(f'Passed standalone practical:{n} observations / {c} numeric substitutions; all three tables, embedded inputs and inert text checked')
