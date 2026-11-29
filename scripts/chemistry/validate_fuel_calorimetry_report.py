import ast,json,sys
from html.parser import HTMLParser
from validate_fuel_calorimetry import reference,D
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
  if self.article is not None and tag=='span':self.article['valueAttribute']=a['data-result']
  if tag=='script':
   self.scripts+=1;assert a.get('id')=='fuel-calorimetry-record-inputs' and a.get('type')=='application/json';self.script=True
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
def expression(text):
 def walk(n):
  if isinstance(n,ast.Constant) and type(n.value) in (int,float):return D(n.value)
  if isinstance(n,ast.UnaryOp) and isinstance(n.op,ast.USub):return -walk(n.operand)
  if isinstance(n,ast.BinOp):
   a,b=walk(n.left),walk(n.right)
   if isinstance(n.op,ast.Add):return a+b
   if isinstance(n.op,ast.Sub):return a-b
   if isinstance(n.op,ast.Mult):return a*b
   if isinstance(n.op,ast.Div):return a/b
  if isinstance(n,ast.Call) and isinstance(n.func,ast.Name) and not n.keywords:
   args=[walk(x) for x in n.args]
   if n.func.id=='min':return min(args)
   if n.func.id=='exp' and len(args)==1:return args[0].exp()
   if n.func.id=='expm1' and len(args)==1:return args[0].exp()-1
  raise AssertionError('Unsupported calculation expression')
 return walk(ast.parse(text,mode='eval').body)
def near(actual,value,scale=None):
 actual=D(actual);assert actual.is_finite()
 tolerance=abs(value)*D('3e-11') if scale is None else max(abs(value)*D('3e-11'),scale*D('3e-12'))
 assert abs(actual-value)<=tolerance,(actual,value,tolerance)
def verify(text):
 doc=Report(text);assert doc.scripts==1 and len(doc.tables)==4
 r=json.loads(doc.payload);trials=r['trials'];assert 0<len(trials)<=40
 assert all(len(t)==len(trials)+1 for t in doc.tables);assert len(doc.articles)==32*len(trials)
 for i,q in enumerate(trials):
  s=reference(q);assert q['station'] in ['heat','weigh-before','weigh-after'];assert len(q['note'])<=4000
  if q['station']=='weigh-before':assert q['seconds']==0
  if q['station']=='weigh-after':assert s['remainingFuelG']==0
  t=q['guideSeconds']
  if t is not None:
   assert type(t) in (int,float) and 0<=t<=180
   index=min(1,int(t//90));local=D(t)-90*index
   assert q['fuel']==('methanol' if index==0 else 'ethanol')
   assert q['station']==('weigh-before' if local<10 else 'heat' if local<80 else 'weigh-after')
   physical=D(0) if local<10 else (local-10)/60*100 if local<70 else 100+(local-70)*2 if local<80 else D(120)
   near(q['seconds'],physical)
   for key,value in [('fuelG',D('.2')),('waterG',D(100)),('canJK',D(40)),('capture',D('.35')),('lossWK',D('.4'))]:assert D(q[key])==value
  prep=doc.tables[0][i+1];assert len(prep)==11 and prep[:2]==[str(i+1),'Methanol reference' if q['fuel']=='methanol' else 'Ethanol reference'] and prep[8]==q['station'] and prep[10]==q['note']
  for actual,key in zip(prep[2:8],['fuelG','waterG','canJK','capture','lossWK','seconds']):near(actual,D(q[key]))
  assert prep[9]==('Manual' if t is None else str(t))
  groups=[['beforeBurnerG','afterBurnerG','burnedG','remainingFuelG','exhaustionS','burningS','coolingS'],['temperatureC','riseK','waterJK','totalJK','waterJ','canJ','heatingLossJ','coolingLossJ','escapedJ','chemicalJ','energyResidualJ'],['referenceJg','apparentWaterJg','capturedStoredJg','reconstructedReferenceJg']]
  for table,keys in zip(doc.tables[1:],groups):
   row=table[i+1];assert len(row)==len(keys)+1 and row[0]==str(i+1)
   for actual,key in zip(row[1:],keys):
    if s[key] is None:assert actual=='Undefined: no fuel burned'
    else:near(actual,s[key],s['chemicalJ'] if key=='energyResidualJ' else None)
  works=[('reference','referenceJg','J/g'),('waterCapacity','waterJK','J/K'),('totalCapacity','totalJK','J/K'),('exhaustion','exhaustionS','s'),('burnTime','burningS','s'),('coolTime','coolingS','s'),('burned','burnedG','g'),('remaining','remainingFuelG','g'),('before','beforeBurnerG','g'),('after','afterBurnerG','g'),('balanceMass',None,'g'),('chemical','chemicalJ','J'),('captured','capturedJ','J'),('escaped','escapedJ','J'),('decay','decayS','1/s'),('heatingDecay','heatingDecay','1'),('coolingDecay','coolingDecay','1'),('phi','phi','1'),('endHeating','endHeatingJ','J'),('lossKernel','lossKernel','1'),('heatingLoss','heatingLossJ','J'),('stored','storedJ','J'),('coolingLoss','coolingLossJ','J'),('totalLoss','lossJ','J'),('rise','riseK','K'),('temperature','temperatureC','°C'),('waterHeat','waterJ','J'),('canHeat','canJ','J'),('apparentWater','apparentWaterJg','J/g'),('apparentStored','capturedStoredJg','J/g'),('reconstructed','reconstructedReferenceJg','J/g'),('balance','energyResidualJ','J')]
  for article,(key,statekey,unit) in zip(doc.articles[i*32:(i+1)*32],works):
   assert article['key']==key and article['strong'] and article['p']
   value=(s['burnedG'] if s['remainingFuelG']==0 else None) if key=='balanceMass' else s[statekey]
   sub,result=article['code'].split(' = ');number,actualunit=result.split(' ',1);assert actualunit==unit
   if value is None:assert number=='Undefined' and article['valueAttribute']=='null'
   else:
    scale=s['chemicalJ'] if key=='balance' else None
    near(number,value,scale);near(article['valueAttribute'],value,scale);near(expression(sub),value,scale)
 return len(trials),len(doc.articles)
if __name__=='__main__':
 n,w=verify(open(sys.argv[1]).read());print(f'Passed {n} calorimetry HTML observations / {w} independent worked substitutions')
