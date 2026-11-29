"""Validate actual standalone HTML tables and substitutions against Decimal accounts."""
import ast,json,sys
from html.parser import HTMLParser
from decimal import Decimal,getcontext
getcontext().prec=70
D=lambda v:Decimal(str(v))
class Report(HTMLParser):
 def __init__(self,text):
  super().__init__();self.tables=[];self.row=None;self.cell=None;self.articles=[];self.article=None;self.capture=None;self.script=False;self.payload='';self.scripts=0;self.feed(text)
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='table':self.tables.append([])
  if tag=='tr':self.row=[]
  if tag in ('td','th'):self.cell=''
  if tag=='article':self.article={'key':a.get('data-working')}
  if self.article is not None and tag in ('p','strong','code'):self.capture=tag;self.article[tag]=''
  if tag=='script':
   self.scripts+=1;assert a.get('id')=='combustion-channels-record-inputs' and a.get('type')=='application/json';self.script=True
 def handle_endtag(self,tag):
  if tag in ('td','th'):self.row.append(self.cell);self.cell=None
  if tag=='tr':self.tables[-1].append(self.row);self.row=None
  if tag=='article':self.articles.append(self.article);self.article=None
  if tag==self.capture:self.capture=None
  if tag=='script':self.script=False
 def handle_data(self,data):
  if self.cell is not None:self.cell+=data
  if self.article is not None and self.capture:self.article[self.capture]+=data
  if self.script:self.payload+=data
def expression(text):
 def walk(n):
  if isinstance(n,ast.Constant) and isinstance(n.value,(int,float)):return D(n.value)
  if isinstance(n,ast.UnaryOp) and isinstance(n.op,ast.USub):return -walk(n.operand)
  if isinstance(n,ast.BinOp):
   a,b=walk(n.left),walk(n.right)
   if isinstance(n.op,ast.Add):return a+b
   if isinstance(n.op,ast.Sub):return a-b
   if isinstance(n.op,ast.Mult):return a*b
   if isinstance(n.op,ast.Div):return a/b
  if isinstance(n,ast.Call) and isinstance(n.func,ast.Name) and n.func.id=='min' and not n.keywords:return min(walk(a) for a in n.args)
  raise AssertionError('Unsupported substitution')
 return walk(ast.parse(text,mode='eval').body)
def near(got,ref,zero_scale=None):
 got=D(got);assert got.is_finite()
 tol=abs(ref)*D('3e-12') if zero_scale is None else max(abs(ref)*D('3e-12'),zero_scale*D('2e-15'))
 assert abs(got-ref)<=tol,(got,ref,tol)
def verify(text):
 doc=Report(text);assert doc.scripts==1 and len(doc.tables)==3
 record=json.loads(doc.payload);trials=record['trials'];assert 0<len(trials)<=40
 assert [len(t) for t in doc.tables]==[len(trials)+1,len(trials)+1,3*len(trials)+1]
 assert len(doc.articles)==20*len(trials)
 for i,q in enumerate(trials):
  channel=q['channel'];ratio,hc,title={'complete':(D(2),D('-393.51'),'Carbon dioxide channel'),'carbon-monoxide':(D('1.5'),D('-110.53'),'Carbon monoxide channel'),'solid-carbon':(D(1),D(0),'Solid carbon reference channel')}[channel]
  assert all(type(q[k]) in (int,float) for k in ('fuelMmol','oxygenMmol','conversion'))
  f,o,c=D(q['fuelMmol'])/1000,D(q['oxygenMmol'])/1000,D(q['conversion']);assert 0<=f<=D('.002') and 0<=o<=D('.004') and 0<=c<=1
  if q['guideSeconds'] is not None:
   t=q['guideSeconds'];assert type(t) in (int,float) and 0<=t<=180
   j=min(2,int(t//60));assert channel==['complete','carbon-monoxide','solid-carbon'][j]
   near(c,max(D(0),min(D(1),(D(t)-60*j-10)/40)));assert f==D('.001') and o==D('.002')
  cap=min(f,o/ratio);x=cap*c;used=ratio*x;lf=f-x;lo=o-used;water=2*x
  co2=x if channel=='complete' else D(0);co=x if channel=='carbon-monoxide' else D(0);carbon=x if channel=='solid-carbon' else D(0)
  h=hc+2*D('-241.826')-D('-74.87');heat=-h*1000*x
  before=[f,4*f,2*o];after=[lf+co2+co+carbon,4*lf+2*water,2*lo+2*co2+co+water]
  prep=doc.tables[0][i+1];assert len(prep)==7 and prep[0]==str(i+1) and prep[1]==title and prep[6]==q['note']
  for got,ref in zip(prep[2:5],[f*1000,o*1000,c]):near(got,ref)
  assert prep[5]==('Manual' if q['guideSeconds'] is None else str(q['guideSeconds']))
  product=doc.tables[1][i+1];assert len(product)==11 and product[0]==str(i+1)
  for got,ref in zip(product[1:],[cap,x,lf,lo,co2,co,carbon,water,h,heat]):near(got,ref)
  for j,e in enumerate(['C','H','O']):
   row=doc.tables[2][i*3+j+1];assert len(row)==5 and row[:2]==[str(i+1),e]
   near(row[2],before[j]);near(row[3],after[j]);near(row[4],after[j]-before[j],max(f,o))
  expected=[('fuel',f,'mol'),('oxygen',o,'mol'),('capacity',cap,'mol'),('extent',x,'mol'),('oxygenUsed',used,'mol'),('fuelRemaining',lf,'mol'),('oxygenRemaining',lo,'mol'),('carbonProduct',x,'mol'),('water',water,'mol'),('enthalpy',h,'kJ/mol'),('release',heat,'J'),('carbonBefore',before[0],'mol atoms'),('carbonAfter',after[0],'mol atoms'),('hydrogenBefore',before[1],'mol atoms'),('hydrogenAfter',after[1],'mol atoms'),('oxygenBefore',before[2],'mol atoms'),('oxygenAfter',after[2],'mol atoms'),('balanceC',after[0]-before[0],'mol atoms'),('balanceH',after[1]-before[1],'mol atoms'),('balanceO',after[2]-before[2],'mol atoms')]
  for article,(key,ref,unit) in zip(doc.articles[i*20:(i+1)*20],expected):
   assert article['key']==key and article['strong'] and article['p']
   substitution,result=article['code'].split(' = ');number,actualunit=result.split(' ',1);assert actualunit==unit
   scale=max(f,o) if key.startswith('balance') else None
   near(number,ref,scale);near(expression(substitution),ref,scale)
 return len(trials),len(doc.articles)
if __name__=='__main__':
 n,w=verify(open(sys.argv[1]).read());print(f'Passed {n} HTML observations / {w} independent worked substitutions')
