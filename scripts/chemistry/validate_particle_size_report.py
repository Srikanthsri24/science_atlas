"""Independent exported-table and substitution audit, using Decimal arithmetic."""
from html.parser import HTMLParser
from decimal import Decimal as D,getcontext
import ast,json,sys,math
getcontext().prec=70
PI=D('3.141592653589793238462643383279502884197169399375105820974944592307816')
class Report(HTMLParser):
 def __init__(self,text):
  super().__init__();self.tables=[];self.row=None;self.cell=None;self.articles=[];self.article=None;self.capture=None;self.payload='';self.script=False;self.scripts=0;self.feed(text)
 def handle_starttag(self,tag,attrs):
  if tag=='table':self.tables.append([])
  if tag=='tr':self.row=[]
  if tag in ('td','th'):self.cell=''
  if tag=='article':self.article={}
  if self.article is not None and tag in ('h4','p','code'):self.capture=tag;self.article[tag]=''
  if tag=='script':self.scripts+=1;assert dict(attrs)=={'type':'application/json','id':'particle-size-record-inputs'};self.script=True
 def handle_endtag(self,tag):
  if tag in ('td','th'):self.row.append(self.cell);self.cell=None
  if tag=='tr':self.tables[-1].append(self.row);self.row=None
  if tag=='article':self.articles.append(self.article);self.article=None
  if tag==self.capture:self.capture=None
  if tag=='script':self.script=False
 def handle_data(self,text):
  if self.cell is not None:self.cell+=text
  if self.article is not None and self.capture:self.article[self.capture]+=text
  if self.script:self.payload+=text

def close(a,b):
 a=D(str(a));assert a.is_finite() and abs(a-b)<=max(abs(b)*D('4e-13'),D('1e-60')),(a,b)
def expr(text):
 def walk(n):
  if isinstance(n,ast.Constant)and type(n.value)in(int,float):return D(ast.get_source_segment(text,n))
  if isinstance(n,ast.UnaryOp)and isinstance(n.op,(ast.USub,ast.UAdd)):return -walk(n.operand)if isinstance(n.op,ast.USub)else walk(n.operand)
  if isinstance(n,ast.BinOp):
   a,b=walk(n.left),walk(n.right)
   if isinstance(n.op,ast.Mult):return a*b
   if isinstance(n.op,ast.Div):return a/b
  if isinstance(n,ast.Call)and isinstance(n.func,ast.Name)and len(n.args)==1 and not n.keywords:
   a=walk(n.args[0])
   if n.func.id=='exp':return a.exp()
   if n.func.id=='ln':return a.ln()
  raise AssertionError('Unsupported expression')
 return walk(ast.parse(text,mode='eval').body)
KEYS=['aNm','bNm','cNm','fieldFactor','zoomMix','probePhase']
def verify(text):
 for h in ['Aim and apparatus','Prediction and plan','Procedure and precautions','Observations','Formula substitution and calculations','Result and conclusion','Assumptions and limitations']:assert f'<h2>{h}</h2>'in text
 doc=Report(text);r=json.loads(doc.payload);trials=r['trials'];n=len(trials)
 assert doc.scripts==1 and 0<n<=30 and len(doc.tables)==3 and [len(t)for t in doc.tables]==[n+1,3*n+1,3*n+1]
 assert [len(t[0])for t in doc.tables]==[10,15,7]and len(doc.articles)==45*n
 for i,raw in enumerate(trials):
  assert set(raw)==set(KEYS+['guideSeconds','sequenceSeconds','note']);q={k:D(str(raw[k]))for k in KEYS}
  for k,(lo,hi)in zip(KEYS,[(.2,100000)]*3+[(1.2,20),(0,1),(0,1)]):assert D(str(lo))<=q[k]<=D(str(hi))
  guide=raw['guideSeconds'];seq=raw['sequenceSeconds']
  if guide is not None:
   assert seq is None and 0<=guide<=180;t=D(str(guide));expected=[D('.5'),D(50),D(5000),D(4)]
   if t<30:mix=D(0);probe=t/30
   elif t<90:mix=(t-30)/60;probe=(t%20)/20
   elif t<120:mix=D(1);probe=(t-90)/30
   elif t<150:mix=1-(t-120)/30;probe=(t%20)/20
   else:mix=D(0);probe=D(1)
   for k,v in zip(KEYS,expected+[mix,probe]):close(q[k],v)
  elif seq is not None:
   assert type(seq)in(int,float)and 0<=seq<=120
   mix=0 if seq in (0,120) else 1 if seq==60 else .5-.5*math.cos(2*math.pi*seq/120)
   close(q['zoomMix'],D(str(mix)))
   close(q['probePhase'],D(1)if seq==120 else D(str(seq%20))/20)
  prep=doc.tables[0][i+1];assert len(prep)==10 and prep[0]==str(i+1)and prep[-1]==raw['note']
  for a,k in zip(prep[1:7],KEYS):close(a,q[k])
  for a,b in zip(prep[7:9],[guide,seq]):
   if b is None:assert a=='Manual'
   else:close(a,D(str(b)))
  ds=[q[k]for k in KEYS[:3]];largest=max(ds);values=[];units=[]
  for j,d in enumerate(ds):
   m=d/D(10)**9;area=PI*m*m;volume=PI*m*m*m/6;sv=6/m;field=q['fieldFactor']*largest*((d/largest).ln()*q['zoomMix']).exp();frac=d/field;probe=d*q['probePhase']
   row=doc.tables[1][3*i+j+1];assert len(row)==15and row[:2]==[str(i+1),'ABC'[j]]
   expected=[d,d/1000,m,m/2,area,volume,sv,field,field/4,frac,100*frac,probe]
   for a,b in zip(row[2:14],expected):close(a,b)
   if abs(frac-D('.01'))>D('1e-14'):assert row[-1]==('Location marker, not particle size'if frac<D('.01')else'Not needed')
   values += [d/1000,m,m/2,area,volume,sv,field,frac,100*frac,field/4,probe]
   units += ['µm','m','m','m²','m³','m⁻¹','nm','1','%','nm','nm']
  for j,(a,b)in enumerate([(0,1),(0,2),(1,2)]):
   ratio=ds[b]/ds[a];pair=[ratio,ratio**2,ratio**3,1/ratio]
   row=doc.tables[2][3*i+j+1];assert len(row)==7and row[:2]==[str(i+1),'ABC'[b]+'/'+'ABC'[a]]
   for actual,want in zip(row[2:],pair+[ratio**3]):close(actual,want)
   values+=pair;units+=['1']*4
  for j,(want,unit)in enumerate(zip(values,units)):
   article=doc.articles[45*i+j];assert article['h4']and article['p'];sub,out=article['code'].split(' = ');result,actualunit=out.split(' ',1);assert actualunit==unit;close(result,want);close(expr(sub),want)
 return n,len(doc.articles)
if __name__=='__main__':
 n,w=verify(open(sys.argv[1]).read());print(f'Passed {n} observations / {w} independent substitutions and all three tables')
