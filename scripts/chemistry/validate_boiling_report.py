"""Independent report audit including readable rounded text and exact references."""
from html.parser import HTMLParser
from decimal import Decimal as D,getcontext,ROUND_HALF_UP
import ast,json,sys
from validate_boiling_measurement import reference,close
getcontext().prec=90
class Report(HTMLParser):
 def __init__(self,text):
  super().__init__();self.tables=[];self.row=None;self.cell=None;self.articles=[];self.article=None;self.capture=None;self.payload='';self.script=False;self.scripts=0;self.feed(text)
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='table':self.tables.append([])
  if tag=='tr':self.row=[]
  if tag in ('td','th'):self.cell={'text':'','value':a.get('data-value')}
  if tag=='article':self.article={}
  if self.article is not None and tag in ('h4','p','code'):self.capture=tag;self.article[tag]=''
  if self.article is not None and tag=='code':self.article['result']=a.get('data-result')
  if tag=='script':self.scripts+=1;assert a=={'type':'application/json','id':'boiling-measurement-record-inputs'};self.script=True
 def handle_endtag(self,tag):
  if tag in ('td','th'):self.row.append(self.cell);self.cell=None
  if tag=='tr':self.tables[-1].append(self.row);self.row=None
  if tag=='article':self.articles.append(self.article);self.article=None
  if tag==self.capture:self.capture=None
  if tag=='script':self.script=False
 def handle_data(self,text):
  if self.cell is not None:self.cell['text']+=text
  if self.article is not None and self.capture:self.article[self.capture]+=text
  if self.script:self.payload+=text

def readable(text,actual):
 a=D(text);v=D(str(actual));assert a.is_finite();assert len(a.as_tuple().digits)<=8,(text,'too many displayed significant digits')
 if v==0:assert a==0
 else:assert abs(a-v)<=D('0.500001')*D(10)**(v.adjusted()-7),(a,v)
def cell(actual,want,key=''):
 if want is None:assert actual=={'text':'Undefined','value':None}
 elif isinstance(want,str):assert actual=={'text':want,'value':None}
 else:assert actual['value']is not None;close(actual['value'],D(str(want)),key);readable(actual['text'],actual['value'])
def expr(text):
 def walk(n):
  if isinstance(n,ast.Constant)and type(n.value)in(int,float):return D(ast.get_source_segment(text,n))
  if isinstance(n,ast.UnaryOp)and isinstance(n.op,(ast.USub,ast.UAdd)):return -walk(n.operand)if isinstance(n.op,ast.USub)else walk(n.operand)
  if isinstance(n,ast.BinOp):
   a,b=walk(n.left),walk(n.right)
   if isinstance(n.op,ast.Add):return a+b
   if isinstance(n.op,ast.Sub):return a-b
   if isinstance(n.op,ast.Mult):return a*b
   if isinstance(n.op,ast.Div):return a/b
  if isinstance(n,ast.Call)and isinstance(n.func,ast.Name)and not n.keywords:
   args=[walk(a)for a in n.args]
   if n.func.id=='min':return min(args)
   if n.func.id=='max':return max(args)
   if n.func.id=='exp'and len(args)==1:return args[0].exp()
   if n.func.id=='ln'and len(args)==1:return args[0].ln()
   if n.func.id=='halfup'and len(args)==1:return args[0].to_integral_value(rounding=ROUND_HALF_UP)
  raise AssertionError('Unsupported calculation expression')
 return walk(ast.parse(text,mode='eval').body)
KEYS=['waterG','soluteMol','powerW','ambientC','offsetAC','offsetBC','resolutionC','seconds']
THERMAL=['temperatureC','boilingC','boilTimeSeconds','preheatSeconds','boilSeconds','inputJ','sensibleJ','lossJ','latentJ','energyResidualJ','refluxG','refluxGPerS','waterG','soluteMol']
MEASUREMENT=['offsetC','resolutionC','analogueC','gridIndex','readingC','roundingErrorC','plateauReadingC']
COMPARISON=['molality','elevationK','physicalDifferenceK','offsetDifferenceK','roundingDifferenceK','readingDifferenceK','boilingDifferenceK','differenceResidualK']
def verify(text):
 for h in ['Aim and apparatus','Prediction and plan','Procedure and precautions','Observations','Formula substitution and calculations','Result and conclusion','Assumptions and limitations']:assert f'<h2>{h}</h2>'in text
 doc=Report(text);r=json.loads(doc.payload);trials=r['trials'];n=len(trials);assert doc.scripts==1and 0<n<=30and len(doc.tables)==4;assert[len(t)for t in doc.tables]==[n+1,2*n+1,2*n+1,n+1]and[len(t[0])for t in doc.tables]==[12,17,9,9]and len(doc.articles)==60*n
 for i,raw in enumerate(trials):
  assert set(raw)==set(KEYS+['guideSeconds','sequenceSeconds','note']);assert raw['resolutionC']in[.01,.05,.1,.2]
  for k,(lo,hi)in zip(KEYS,[(100,250),(0,.02),(20,300),(10,30),(-.2,.2),(-.2,.2),(.01,.2),(0,1200)]):assert type(raw[k])in(int,float)and lo<=raw[k]<=hi
  guide=raw['guideSeconds'];seq=raw['sequenceSeconds']
  if guide is not None:
   assert seq is None and type(guide)in(int,float)and 0<=guide<=180;t=D(str(guide));base=dict(waterG=100,soluteMol=D('.01'),powerW=250,ambientC=20,offsetAC=0,offsetBC=D(0),resolutionC=D('.01'),seconds=4*t)
   if 90<=t<120:base['resolutionC']=D('.2')
   if 120<=t<150:base['offsetBC']=D('.1')*(t-120)/30
   for k,v in base.items():close(raw[k],D(str(v)),k)
  elif seq is not None:assert type(seq)in(int,float)and 0<=seq<=120;close(raw['seconds'],D(str(seq))*10,'seconds')
  prep=doc.tables[0][i+1];assert len(prep)==12;cell(prep[0],i+1)
  for actual,k in zip(prep[1:9],KEYS):cell(actual,raw[k],k)
  for actual,want in zip(prep[9:11],[guide,seq]):cell(actual,'Manual'if want is None else want,'time')
  cell(prep[-1],raw['note'])
  actual={'a':{'temperatureC':doc.tables[1][2*i+1][3]['value']},'b':{'temperatureC':doc.tables[1][2*i+2][3]['value']}};s=reference({k:raw[k]for k in KEYS},actual)
  for j,key in enumerate(['a','b']):
   a=s[key];row=doc.tables[1][2*i+j+1];assert len(row)==17;cell(row[0],i+1);cell(row[1],key.upper());cell(row[2],'Boiling'if a['boiling']else'Warming'if a['canBoil']else'Sub-boiling heating limit')
   for c,k in zip(row[3:],THERMAL):cell(c,a[k],k)
   row=doc.tables[2][2*i+j+1];assert len(row)==9;cell(row[0],i+1);cell(row[1],key.upper())
   for c,k in zip(row[2:],MEASUREMENT):cell(c,raw['resolutionC']if k=='resolutionC'else a[k],k)
  row=doc.tables[3][i+1];assert len(row)==9;cell(row[0],i+1)
  for c,k in zip(row[1:],COMPARISON):cell(c,s[k],k)
  workingKeys=['waterKg','molality','elevationK','capacityJPerK','thermalRatePerS','equilibriumTemperatureC'];values=[s[k]for k in workingKeys];units=['kg','mol kg⁻¹','K','J K⁻¹','s⁻¹','°C']
  perKeys=['boilingC','plateauLossW','boilTimeSeconds','preheatSeconds','boilSeconds','temperatureRiseK','temperatureC','inputJ','sensibleJ','preheatLossJ','boilingLossJ','lossJ','latentPowerW','latentJ','refluxG','refluxGPerS','waterG','soluteMol','analogueC','gridIndex','readingC','roundingErrorC','plateauReadingC','energyResidualJ'];perUnits=['°C','W','s','s','s','K','°C','J','J','J','J','J','W','J','g','g s⁻¹','g','mol','°C','1','°C','K','°C','J']
  for k in ['a','b']:values.extend(s[k][j]for j in perKeys);workingKeys+=perKeys;units+=perUnits
  diffs=['physicalDifferenceK','offsetDifferenceK','roundingDifferenceK','readingDifferenceK','boilingDifferenceK','differenceResidualK'];values.extend(s[k]for k in diffs);workingKeys+=diffs;units+=['K']*6;assert len(values)==len(units)==60
  for j,(want,unit,key)in enumerate(zip(values,units,workingKeys)):
   a=doc.articles[60*i+j];assert a['h4']and a['p'];sub,out=a['code'].split(' = ');display,actualUnit=out.split(' ',1);assert actualUnit==unit
   if want is None:assert a['result']=='Undefined'and display=='Undefined'and sub=='undefined'
   else:close(a['result'],want,key);readable(display,a['result']);close(expr(sub),want,key)
 return n,len(doc.articles)
if __name__=='__main__':
 n,w=verify(open(sys.argv[1]).read());print(f'Passed {n} observations / {w} independently substituted calculations, exact references, readable results and four tables')
