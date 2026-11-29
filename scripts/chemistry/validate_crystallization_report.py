"""Independent crystallization report, units and complete material-ledger audit."""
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
  if tag=='script':self.scripts+=1;assert dict(attrs)=={'type':'application/json','id':'crystallization-record-inputs'};self.script=True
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
 a=D(str(a));assert a.is_finite() and abs(a-b)<=max(abs(b)*D('5e-12'),D('5e-12')),(a,b)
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
   if n.func.id=='min':return min(walk(a)for a in n.args)
   if n.func.id=='max':return max(walk(a)for a in n.args)
   assert len(n.args)==1
   a=walk(n.args[0])
   if n.func.id=='exp':return a.exp()
   if n.func.id=='ln':return a.ln()
  raise AssertionError('Unsupported expression')
 return walk(ast.parse(text,mode='eval').body)
from validate_crystallization_yield import reference
KEYS=['chargeG','waterG','hotC','coldC','washWaterG','handlingFraction','progress']
POOL_LABELS=['Preparation dissolved','Preparation solid','Hot residue removed','Crystallizer dissolved','Crystallizer crystals','Mother-liquor solute','Filter crystal cake','Wash solute','Handling loss','Dry recovered crop','Preparation water','Crystallizer water','Mother-liquor water','Used wash water','Unused wash stock']
def verify(text):
 for h in ['Aim and apparatus','Prediction and plan','Procedure and precautions','Observations','Formula substitution and calculations','Result and conclusion','Assumptions and limitations']:assert f'<h2>{h}</h2>'in text
 doc=Report(text);r=json.loads(doc.payload);trials=r['trials'];n=len(trials);assert doc.scripts==1and 0<n<=30and len(doc.tables)==3;assert [len(t)for t in doc.tables]==[n+1,15*n+1,n+1]and[len(t[0])for t in doc.tables]==[11,5,11]and len(doc.articles)==41*n
 for i,raw in enumerate(trials):
  assert set(raw)==set(KEYS+['guideSeconds','sequenceSeconds','note']);q={k:D(str(raw[k]))for k in KEYS};p=q['progress']
  for k,(lo,hi)in zip(KEYS,[(0,40),(20,100),(60,90),(5,40),(0,10),(0,.1),(0,1)]):assert type(raw[k])in(int,float)and D(str(lo))<=q[k]<=D(str(hi))
  guide=raw['guideSeconds'];seq=raw['sequenceSeconds']
  if guide is not None:
   assert seq is None and type(guide)in(int,float)and 0<=guide<=180;expected=[20,50,80,20,2,.02]
   for k,v in zip(KEYS,expected):close(q[k],D(str(v)))
   close(p,D(str(guide))/180)
  elif seq is not None:assert type(seq)in(int,float)and 0<=seq<=120;close(p,D(str(seq))/120)
  s=reference({k:raw[k]for k in KEYS});stage='heat'if p<D('.15')else'hot-filter'if p<D('.3')else'cool'if p<D('.6')else'cold-filter'if p<D('.75')else'wash'if p<D('.9')else'dry-transfer'
  row=doc.tables[0][i+1];assert len(row)==11and row[0]==str(i+1)and row[-1]==raw['note']
  for actual,k in zip(row[1:8],KEYS):close(actual,q[k])
  for actual,want in zip(row[8:10],[guide,seq]):
   if want is None:assert actual=='Manual'
   else:close(actual,D(str(want)))
  for j,(label,(_,mass))in enumerate(zip(POOL_LABELS,s['current'].items())):
   row=doc.tables[1][15*i+j+1];assert len(row)==5and row[:2]==[str(i+1),stage]and row[3]==label;close(row[2],s['temperatureC']);close(row[4],mass)
  row=doc.tables[2][i+1];assert len(row)==11and row[0]==str(i+1)
  for actual,k in zip(row[1:],['hotResidueG','coldDissolvedG','availableCrystalG','washLossG','handlingLossG','recoveredG','recoveryPercent','crystalRecoveryPercent','soluteResidualG','waterResidualG']):
   if s[k]is None:assert actual=='Undefined'
   else:close(actual,s[k])
  values=[s[k]for k in ['hotSolubility','coldSolubility','hotCapacityG','coldCapacityG','hotDissolvedG','hotResidueG','coldDissolvedG','availableCrystalG','washCapacityG','washLossG','postWashG','handlingLossG','recoveredG','unrecoveredG','recoveryPercent','crystalRecoveryPercent','finalResidualG']];units=['g per100g water']*2+['g']*12+['%','%','g']
  for a,b in [(0,.15),(.15,.3),(.3,.6),(.6,.75),(.75,.9),(.9,1)]:values.append(max(D(0),min(D(1),(p-D(str(a)))/(D(str(b))-D(str(a))))));units.append('1')
  values.append(s['temperatureC']);units.append('°C');values+=list(s['current'].values())+[s['soluteResidualG'],s['waterResidualG']];units+=['g']*17
  assert len(values)==len(units)==41
  for j,(want,unit)in enumerate(zip(values,units)):
   article=doc.articles[41*i+j];assert article['h4']and article['p'];sub,out=article['code'].split(' = ');result,actualunit=out.split(' ',1);assert actualunit==unit
   if want is None:assert result=='Undefined'and sub=='undefined'
   else:close(result,want);close(expr(sub),want)
 return n,len(doc.articles)
if __name__=='__main__':
 n,w=verify(open(sys.argv[1]).read());print(f'Passed {n} observations / {w} independent substituted calculations, units and complete material-pool tables')
