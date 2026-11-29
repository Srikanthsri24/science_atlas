"""Independent report tables, input provenance, dimensional units and decimal substitutions."""
import ast,json,sys
from decimal import Decimal as D,getcontext
from validate_water_purification import reference,METHODS,FIELDS
from validate_fuel_calorimetry_report import Report as BaseReport
getcontext().prec=80
class Report(BaseReport):
 def handle_starttag(self,tag,attrs):
  if tag=='script':
   a=dict(attrs);assert a.get('id')=='purification-record-inputs';attrs=[(k,'fuel-calorimetry-record-inputs'if k=='id'else v)for k,v in attrs]
  super().handle_starttag(tag,attrs)
TITLES=['Coarse-screen reference','Selective carbon reference','Selected disinfection reference','Ideal nonvolatile separation']
INPUTS=['volumeMl','suspendedMg','saltMg','dyeMg','activeMarkerEq','screenCapture','carbonCapacityMg','fullLogReduction','distillRecovery','progress']
DEFAULT=[200,200,400,10,20000,.9,6,3,.6,0]
def near(a,b,tol=D('1e-10')):
 if b is None:assert a=='Undefined';return
 a=D(str(a));assert a.is_finite()and abs(a-b)<=max(abs(b)*D('3e-11'),tol),(str(a),str(b))
def expression(text):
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
   a=[walk(x)for x in n.args]
   if n.func.id=='min':return min(a)
   if len(a)==1:
    if n.func.id=='exp':return a[0].exp()
    if n.func.id=='expm1':return a[0].exp()-1
    if n.func.id=='ln':return a[0].ln()
  raise AssertionError('Unsupported substitution')
 return walk(ast.parse(text,mode='eval').body)
def verify(text):
 assert "Water density 1 g/mL; chosen vaporization reference 2256.4 J/g." in text
 for heading in ["Aim","Apparatus and references","Prediction and plan","Procedure","Observation tables","Formulas and substitutions","Result and conclusion","Assumptions and limitations"]:assert f"<h2>{heading}</h2>" in text
 doc=Report(text);assert doc.scripts==1and len(doc.tables)==4;r=json.loads(doc.payload);trials=r['trials'];assert 0<len(trials)<=30
 assert[len(t)for t in doc.tables]==[len(trials)+1,2*len(trials)+1,len(trials)+1,len(trials)+1]
 assert[len(t[0])for t in doc.tables]==[15,8,11,7]
 for table,col,title in [(0,2,'Initial water / mL'),(0,10,'Recovery / 1'),(1,2,'Water / mL'),(1,6,'Active / eq'),(2,1,'Assay location'),(2,5,'Mean dye / mg L−1'),(2,8,'Current outlet dye / mg L−1'),(3,6,'Ideal latent contribution / J')]:assert doc.tables[table][0][col]==title
 count=0
 for i,q in enumerate(trials):
  assert set(q)==set(INPUTS+['method','guideSeconds','sequenceSeconds','note']);method=q['method'];assert method in METHODS;index=METHODS.index(method)
  for k,(lo,hi)in zip(INPUTS,[(100,300),(0,500),(0,1000),(0,20),(0,1e6),(0,1),(0,20),(0,6),(0,.8),(0,1)]):assert type(q[k])in(int,float)and lo<=q[k]<=hi
  g=q['guideSeconds'];seq=q['sequenceSeconds']
  if g is not None:
   assert seq is None and 0<=g<=240;idx=min(3,int(g//60));assert idx==index;local=g-idx*60;expected=0if local<10else (local-10)/40if local<50else 1
   for k,v in zip(INPUTS,DEFAULT):near(q[k],D(expected if k=='progress'else v))
  if seq is not None:assert 0<=seq<=120;near(q['progress'],D(min(1,seq/100)))
  b=reference({k:q[k]for k in INPUTS})[index];p={k:D(q[k])for k in INPUTS};prep=doc.tables[0][i+1];assert len(prep)==15and prep[0]==str(i+1)and prep[1]==TITLES[index]and prep[-1]==q['note']
  for actual,k in zip(prep[2:12],INPUTS):near(actual,p[k])
  for actual,v in zip(prep[12:14],[g,seq]):
   if v is None:assert actual=='Manual'
   else:near(actual,D(v))
  for j,k in enumerate(['main','product']):
   row=doc.tables[1][2*i+j+1];assert len(row)==8and row[:2]==[str(i+1),k]
   for actual,field in zip(row[2:],FIELDS):near(actual,b[k][field])
  row=doc.tables[2][i+1];assert len(row)==11and row[:2]==[str(i+1),b['assayLocation']]
  vals=[b['assay']['waterMl'],*b['concentrations'].values(),b['outletDyeMgL'],b['retained']['suspendedMg'],b['retained']['dyeMg']]
  for a,v in zip(row[2:],vals):near(a,v)
  row=doc.tables[3][i+1];assert len(row)==7and row[0]==str(i+1)
  for a in row[1:6]:near(a,D(0),max(D(1),p['activeMarkerEq'])*D('3e-15'))
  if method=='distill':near(row[6],b['latentEnergyJ'])
  else:assert row[6]=='Not applicable'
  works=[('volume',b['product']['waterMl'],'mL'),('remaining',b['main']['waterMl'],'mL')]
  if method=='screen':works+=[('capture',b['retained']['suspendedMg'],'mg')]
  if method=='carbon':works+=[('capture',b['retained']['dyeMg'],'mg'),('threshold',b['carbonBreakthroughFraction'],'1'),('dyeCollected',b['product']['dyeMg'],'mg')]
  if method in ['disinfect','distill']:works+=[('log',b['appliedLogReduction'],'1'),('active',b['main']['activeEq'],'eq'),('inactive',b['main']['inactiveEq'],'eq')]
  works +=[(k,b['concentrations'][k],'mg/L')for k in ['suspendedMgL','saltMgL','dyeMgL']]+[('activeConcentration',b['concentrations']['activeEqMl'],'eq/mL'),('outlet',b['outletDyeMgL'],'mg/L')]
  if method=='distill':works +=[('potSalt',b['mainConcentrations']['saltMgL'],'mg/L'),('latent',b['latentEnergyJ'],'J')]
  works +=[(k,D(0),unit)for k,unit in [('waterClosure','mL'),('solidClosure','mg'),('saltClosure','mg'),('dyeClosure','mg'),('markerClosure','eq')]]
  for key,value,unit in works:
   a=doc.articles[count];count+=1;assert a['key']==key and a['strong']and a['p'];sub,result=a['code'].split(' = ');visible,actualunit=result.split(' ',1);assert actualunit==unit
   if value is None:assert visible=='Undefined'and a['valueAttribute']=='null'and sub.startswith('Undefined')
   else:
    tol=D('3e-9')if unit=='eq'else D('1e-10');near(visible,value,tol);near(a['valueAttribute'],value,tol);near(expression(sub),value,tol)
 assert count==len(doc.articles)
 return len(trials),count
if __name__=='__main__':
 n,w=verify(open(sys.argv[1]).read());print(f'Passed {n} observations / {w} independent substitutions and four compartment/assay tables')
