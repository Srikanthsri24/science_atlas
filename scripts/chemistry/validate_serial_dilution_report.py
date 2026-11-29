"""Audit downloaded HTML tables against independent transfer balances and evaluate substitutions."""
from html.parser import HTMLParser
from decimal import Decimal as D
import json,sys
from validate_serial_dilution import reference
from validate_serial_dilution_record import verify
class Report(HTMLParser):
 def __init__(self,text):
  super().__init__();self.tables=[];self.row=None;self.cell=None;self.article=None;self.articles=[];self.capture=None;self.script=False;self.payload='';self.scripts=0;self.feed(text)
 def handle_starttag(self,tag,attrs):
  a=dict(attrs);assert tag not in ('img','iframe','object'),tag
  if tag=='table':self.tables.append([])
  if tag=='tr':self.row=[]
  if tag in ('td','th'):self.cell=''
  if tag=='article':self.article={}
  if self.article is not None and tag in ('h4','p','code'):self.capture=tag;self.article[tag]=''
  if self.article is not None and tag=='code':self.article['result']=a.get('data-result')
  if tag=='script':assert a=={'type':'application/json','id':'serial-dilution-record-inputs'};self.scripts+=1;self.script=True
 def handle_endtag(self,tag):
  if tag in ('td','th'):self.row.append(self.cell);self.cell=None
  if tag=='tr':self.tables[-1].append(self.row);self.row=None
  if tag=='article':self.articles.append(self.article);self.article=None
  if tag==self.capture:self.capture=None
  if tag=='script':self.script=False
 def handle_data(self,text):
  if self.cell is not None:self.cell+=text
  if self.capture and self.article is not None:self.article[self.capture]+=text
  if self.script:self.payload+=text
keys=['stockM','aliquotMl','finalMl','stages','biasPercent','mixCompletion','seconds']
def check(path):
 p=Report(open(path).read());assert p.scripts==1;r=json.loads(p.payload);assert len(p.tables)==len(r['trials']);count=0;offset=0
 for trial,table in zip(r['trials'],p.tables):
  q={k:trial[k]for k in keys};s=reference(q);assert len(table)==trial['stages']+1
  for row,t in zip(table[1:],s['tubes']):
   want=[t['stage'],'Yes'if t['progress']['delivered']else'Not yet',t['observedPreparedM']if t['observedPreparedM']is not None else'Undefined',t['observedNextSampleM']if t['observedNextSampleM']is not None else'Not sampled',t['volumeMl'],t['meanM'],t['lowerM'],t['upperM']if t['upperM']is not None else'Empty',t['idealMixedPredictionM']]
   assert len(row)==len(want)
   for a,b in zip(row,want):
    if isinstance(b,str):assert a==b,(a,b)
    else:assert abs(D(a)-b)<=max(D('1e-25'),abs(b)*D('5.1e-8')),(a,b)
  n=16*trial['stages']+11;articles=p.articles[offset:offset+n];assert len(articles)==n;offset+=n
  workings=[]
  for a in articles:
   sub=a['code'].split(' = ',1)[0];result=None if a['result']=='Undefined'else float(a['result']);workings.append(dict(key=a['h4'],formula=a['p'],substitution=sub,result=result,unit=a['code'].rsplit(' ',1)[-1]))
  count+=verify([dict(inputs=q,table=dict(rows=table[1:]),workings=workings)])
 assert offset==len(p.articles)
 return len(r['trials']),count
if __name__=='__main__':
 n,c=check(sys.argv[1]);print(f'Passed standalone practical: {n} actual observations / {c} numeric substitutions; historical/current table values, safe embedded inputs and inert literal text checked')
