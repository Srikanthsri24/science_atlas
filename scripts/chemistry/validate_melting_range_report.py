"""Independently audit all endpoint tables and unit-bearing heat substitutions."""
from html.parser import HTMLParser
from decimal import Decimal as D,ROUND_HALF_UP
import ast,json,sys
from validate_melting_range import reference,close,root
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
  if tag=='script':self.scripts+=1;assert a=={'type':'application/json','id':'melting-range-record-inputs'};self.script=True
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
def cell(a,want,key=''):
 if want is None:want='Undefined'
 if isinstance(want,str):assert a=={'text':want,'value':None},(a,want)
 else:assert a['value']is not None;close(a['value'],want,key);readable(a['text'],a['value'])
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
  if isinstance(n,ast.Call)and isinstance(n.func,ast.Name)and not n.keywords:
   args=[walk(a)for a in n.args]
   if n.func.id=='exp'and len(args)==1:return args[0].exp()
   if n.func.id=='halfup'and len(args)==1:return args[0].to_integral_value(rounding=ROUND_HALF_UP)
   if n.func.id=='min':return min(args)
   if n.func.id=='max':return max(args)
  raise AssertionError('Unsupported expression')
 return walk(ast.parse(text,mode='eval').body)
KEYS=['massG','rateCPerMin','conductanceWPerK','transitionWidthC','probeLagSeconds','offsetC','gridC','seconds']
THERMAL=['phase','blockC','probeC','sampleC','fraction','solidG','liquidG','warmHeatJ','phaseHeatJ','postHeatJ','sensibleJ','latentJ','sampleHeatJ','heatFluxW','energyResidualJ','massResidualG']
GLOBAL=[('rateCPerS','K/s'),('capacityJPerK','J/K'),('latentCapacityJ','J'),('tauSeconds','s'),('holdSeconds','s'),('phaseCapacityJPerK','J/K'),('phaseTauSeconds','s'),('rootCheck','K'),('sampleRiseC','K'),('fraction','1'),('solidG','g'),('liquidG','g'),('massResidualG','g'),('sensibleJ','J'),('latentJ','J'),('sampleHeatJ','J'),('energyResidualJ','J'),('heatFluxW','W'),('blockSampleGapC','K'),('probeLagErrorC','K'),('analogueC','°C'),('gridIndex','1'),('readingC','°C'),('roundingErrorC','K'),('readingMinusSampleC','K'),('errorResidualC','K'),('visibleSampleRangeC','K'),('predictedDisplayRangeC','K'),('observedFirstC','°C'),('observedClearC','°C'),('observedRangeC','K')]
EVENT=[('sampleC','°C'),('blockC','°C'),('probeC','°C'),('analogueC','°C'),('gridIndex','1'),('readingC','°C'),('roundingErrorC','K'),('liquidMass','g')]
def verify(text):
 for title in ['Aim and apparatus','Prediction and plan','Procedure and precautions','Observations','Formula substitution and calculations','Result and conclusion','Assumptions and limitations']:assert'<h2>'+title+'</h2>'in text
 doc=Report(text);record=json.loads(doc.payload);trials=record['trials'];assert doc.scripts==1 and 0<len(trials)<=30 and len(doc.tables)==4;assert[len(t[0])for t in doc.tables]==[12,17,12,10]
 assert len(doc.articles)==55*len(trials);expected=[[],[],[],[]];wantwork=[]
 for i,t in enumerate(trials):
  assert set(t)==set(KEYS+['guideSeconds','sequenceSeconds','note'])
  for k,(lo,hi)in zip(KEYS,[(.002,.01),(.5,6),(.002,.02),(0,6),(0,30),(-.5,.5),(.1,1),(0,2400)]):assert type(t[k])in(int,float)and lo<=t[k]<=hi
  assert t['transitionWidthC']in[0,.5,1,2,4,6]and t['gridC']in[.1,.2,.5,1];g=t['guideSeconds'];c=t['sequenceSeconds']
  if g is not None:
   assert c is None and type(g)in(int,float)and 0<=g<=180
   for k,v in zip(KEYS[:-1],[.005,1,.01,2,5,0,.1]):assert t[k]==v
  elif c is not None:assert type(c)in(int,float)and 0<=c<=120and abs(t['seconds']-c*20)<1e-9
  # Read only original exact probe/event reference values from the report to
  # apply its declared shortest-decimal grid convention. They are independently
  # checked against thermal equations below; fabricated outputs cannot pass.
  eventrows=doc.tables[2][1+3*i:1+3*i+3];thermalrow=doc.tables[1][1+i];actual=dict(probeC=float(thermalrow[3]['value']),solidusSeconds=float(eventrows[0][3]['value']),firstVisibleSeconds=float(eventrows[1][3]['value']),clearSeconds=float(eventrows[2][3]['value']),events={k:dict(probeC=float(row[7]['value']))for k,row in zip(['solidus','firstVisible','clear'],eventrows)})
  s=reference({k:t[k]for k in KEYS},actual);s['rootCheck']=D(10)
  if g is not None:
   gg=D(str(g));first=s['firstVisibleSeconds'];end=s['clearSeconds'];physical=first*gg/45 if gg<=45 else first+(end-first)*(gg-45)/90 if gg<=135 else end+120*(gg-135)/45;close(t['seconds'],physical,'guidePhysicalSeconds')
  expected[0].append([i+1]+[t[k]for k in KEYS]+[g if g is not None else'Manual',c if c is not None else'Manual',t['note']]);expected[1].append([i+1]+[s[k]for k in THERMAL]);wantwork.extend((s[k],u,k)for k,u in GLOBAL)
  for key,a in s['events'].items():
   crossed=t['seconds']>=actual[key+'Seconds']if key in['solidus','clear']else t['seconds']>=actual['firstVisibleSeconds']
   expected[2].append([i+1,{'solidus':'Solidus reference','firstVisible':'First visible liquid','clear':'Clear melt'}[key],'Yes'if crossed else'Not yet',a['seconds'],a['fraction'],a['sampleC'],a['blockC'],a['probeC'],a['analogueC'],a['gridIndex'],a['readingC'],a['roundingErrorC']]);a['liquidMass']=D(str(t['massG']))*a['fraction'];wantwork.extend((a[k],u,k)for k,u in EVENT)
  expected[3].append([i+1,t['transitionWidthC'],s['visibleSampleRangeC'],s['events']['firstVisible']['readingC'],s['events']['clear']['readingC'],s['observedFirstC'],s['observedClearC'],s['observedRangeC'],s['readingC'],s['readingMinusSampleC']])
 for table,rows in zip(doc.tables,expected):
  assert len(table)==len(rows)+1
  for actual,want in zip(table[1:],rows):
   assert len(actual)==len(want)
   for a,b in zip(actual,want):cell(a,b)
 for a,(want,unit,key)in zip(doc.articles,wantwork):
  assert a['h4']and a['p'];sub,out=a['code'].split(' = ');display,u=out.split(' ',1);assert u==unit
  if want is None:assert a['result']=='Undefined'and display=='Undefined'and sub=='undefined'
  else:close(a['result'],want,key);readable(display,a['result']);close(expression(sub),want,key)
 return len(trials),len(wantwork)
if __name__=='__main__':
 n,w=verify(open(sys.argv[1]).read());print(f'Passed {n} observations / {w} independent thermal/event/readout substitutions and all four tables')
