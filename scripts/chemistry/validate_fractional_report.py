"""Audit original inputs, all table values and every unit-bearing substitution."""
from html.parser import HTMLParser
from decimal import Decimal as D
import ast,json,sys
from validate_fractional_distillation import reference,close
class Report(HTMLParser):
 def __init__(self,text):
  super().__init__();self.tables=[];self.row=None;self.cell=None;self.article=None;self.articles=[];self.capture=None;self.script=False;self.scripts=0;self.payload='';self.feed(text)
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='table':self.tables.append([])
  if tag=='tr':self.row=[]
  if tag in('td','th'):self.cell=dict(text='',value=a.get('data-value'))
  if tag=='article':self.article={}
  if self.article is not None and tag in('h4','p','code'):self.capture=tag;self.article[tag]=''
  if self.article is not None and tag=='code':self.article['result']=a.get('data-result')
  if tag=='script':self.scripts+=1;assert a=={'type':'application/json','id':'fractional-distillation-record-inputs'};self.script=True
 def handle_endtag(self,tag):
  if tag in('td','th'):self.row.append(self.cell);self.cell=None
  if tag=='tr':self.tables[-1].append(self.row);self.row=None
  if tag=='article':self.articles.append(self.article);self.article=None
  if tag==self.capture:self.capture=None
  if tag=='script':self.script=False
 def handle_data(self,t):
  if self.cell is not None:self.cell['text']+=t
  if self.article is not None and self.capture:self.article[self.capture]+=t
  if self.script:self.payload+=t

def readable(text,value):
 a=D(text);v=D(str(value));assert a.is_finite()and len(a.as_tuple().digits)<=8
 if not v:assert a==0
 else:assert abs(a-v)<=D('.500001')*D(10)**(v.adjusted()-7)
def cell(a,want):
 if want is None:want='Undefined'
 if isinstance(want,str):assert a=={'text':want,'value':None},(a,want)
 else:assert a['value']is not None;close(a['value'],want);readable(a['text'],a['value'])
def expression(text):
 def walk(n):
  if isinstance(n,ast.Constant)and type(n.value)in(int,float):return D(ast.get_source_segment(text,n))
  if isinstance(n,ast.UnaryOp)and isinstance(n.op,(ast.UAdd,ast.USub)):return -walk(n.operand)if isinstance(n.op,ast.USub)else walk(n.operand)
  if isinstance(n,ast.BinOp):
   a,b=walk(n.left),walk(n.right)
   if isinstance(n.op,ast.Add):return a+b
   if isinstance(n.op,ast.Sub):return a-b
   if isinstance(n.op,ast.Mult):return a*b
   if isinstance(n.op,ast.Div):return a/b
  raise AssertionError('Unsupported expression')
 return walk(ast.parse(text,mode='eval').body)
KEYS=['feedMolPerMin','feedA','alpha','refluxRatio','distillateFraction','trays','seconds']
FLOW=['feedStage','equilibriumStages','D','B','L','V','Ls','xD','xB','streamRecoveryPercent','dutyW','totalRateResidual','lightRateResidual']
COLLECTION=['feedMoles','distillateMoles','bottomsMoles','feedAMoles','distillateAMoles','bottomsAMoles','collectedDistillateA','collectedBottomsA','collectedRecoveryPercent','reboilerEnergyJ','condenserEnergyJ','totalMolesResidual','lightMolesResidual']
STAGE=['liquidA','vapourA','inLiquid','outLiquid','inVapour','outVapour','inLiquidA','inVapourA','feedFlow','lightIn','lightOut','lightResidual','totalResidual']
WORK=[('minutes','min'),('D','mol/min'),('B','mol/min'),('L','mol/min'),('V','mol/min'),('Ls','mol/min'),('equilibriumStages','1'),('xD','1'),('xB','1'),('feedMoles','mol'),('distillateMoles','mol'),('bottomsMoles','mol'),('feedAMoles','mol'),('distillateAMoles','mol'),('bottomsAMoles','mol'),('streamRecoveryPercent','%'),('collectedRecoveryPercent','%'),('collectedDistillateA','1'),('collectedBottomsA','1'),('dutyW','W'),('reboilerEnergyJ','J'),('condenserEnergyJ','J'),('totalRateResidual','mol/min'),('lightRateResidual','mol/min'),('totalMolesResidual','mol'),('lightMolesResidual','mol')]
def verify(text):
 for title in ['Aim and apparatus','Prediction and plan','Procedure and precautions','Observations','Formula substitution and calculations','Result and conclusion','Assumptions and limitations']:assert'<h2>'+title+'</h2>'in text
 doc=Report(text);r=json.loads(doc.payload);trials=r['trials'];assert doc.scripts==1and 0<len(trials)<=30and len(doc.tables)==4
 assert[len(t[0])for t in doc.tables]==[11,14,14,17]
 expected=[[],[],[],[]];wanted=[]
 for i,t in enumerate(trials):
  assert set(t)==set(KEYS+['guideSeconds','sequenceSeconds','note'])
  for k,(lo,hi)in zip(KEYS,[(.2,2),(.1,.9),(1,4),(.5,6),(.15,.85),(3,8),(0,600)]):assert type(t[k])in(int,float)and lo<=t[k]<=hi
  assert t['trays']==int(t['trays']);g=t['guideSeconds'];c=t['sequenceSeconds']
  if g is not None:
   assert c is None and type(g)in(int,float)and 0<=g<=180
   defaults=[1,.4,2.5,3,.4,5,g*10/3]
   for k,v in zip(KEYS,defaults):assert abs(t[k]-v)<1e-10
  elif c is not None:assert type(c)in(int,float)and 0<=c<=120and abs(t['seconds']-c*5)<1e-9
  s=reference({k:t[k]for k in KEYS})
  expected[0].append([i+1]+[t[k]for k in KEYS]+[g if g is not None else'Manual',c if c is not None else'Manual',t['note']]);expected[1].append([i+1]+[s[k]for k in FLOW]);expected[2].append([i+1]+[s[k]for k in COLLECTION]);wanted.extend((s[k],u)for k,u in WORK)
  for a in s['stages']:
   expected[3].append([i+1,a['stage'],a['kind'],'Yes'if a['feed']else'No']+[('Not applicable'if k=='inVapourA'and a[k]is None else a[k])for k in STAGE]);wanted.extend((a[k],u)for k,u in [('liquidA','1'),('vapourA','1'),('lightIn','mol/min'),('lightOut','mol/min'),('lightResidual','mol/min'),('totalResidual','mol/min')])
 assert len(wanted)==len(doc.articles)
 for table,rows in zip(doc.tables,expected):
  assert len(table)==len(rows)+1
  for actual,want in zip(table[1:],rows):
   assert len(actual)==len(want)
   for a,b in zip(actual,want):cell(a,b)
 for a,(want,unit)in zip(doc.articles,wanted):
  assert a['h4']and a['p'];sub,out=a['code'].split(' = ');display,u=out.split(' ',1);assert u==unit
  if want is None:assert a['result']=='Undefined'and display=='Undefined'and sub=='undefined'
  else:close(a['result'],want,a['h4']);readable(display,a['result']);close(expression(sub),want,a['h4'])
 return len(trials),len(wanted)
if __name__=='__main__':
 n,w=verify(open(sys.argv[1]).read());print(f'Passed {n} observations / {w} independently verified substitutions and all four observation tables')
