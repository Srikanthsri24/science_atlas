import ast,json,sys
from validate_biodegradation import reference,D,near
from validate_fuel_calorimetry_report import Report as BaseReport
class Report(BaseReport):
 def __init__(self,text):
  self.referenceHeadings=[];self.referenceText=None;super().__init__(text)
 def handle_starttag(self,tag,attrs):
  if tag=='h4':self.referenceText=''
  if tag=='script':
   a=dict(attrs);assert a.get('id')=='biodegradation-record-inputs';attrs=[(k,'fuel-calorimetry-record-inputs' if k=='id' else v) for k,v in attrs]
  super().handle_starttag(tag,attrs)
 def handle_data(self,text):
  if self.referenceText is not None:self.referenceText+=text
  super().handle_data(text)
 def handle_endtag(self,tag):
  if tag=='h4':self.referenceHeadings.append(self.referenceText);self.referenceText=None
  super().handle_endtag(tag)
def expression(text):
 def walk(n):
  if isinstance(n,ast.Constant) and type(n.value) in (int,float):return D(ast.get_source_segment(text,n))
  if isinstance(n,ast.UnaryOp) and isinstance(n.op,ast.USub):return -walk(n.operand)
  if isinstance(n,ast.BinOp):
   a,b=walk(n.left),walk(n.right)
   if isinstance(n.op,ast.Add):return a+b
   if isinstance(n.op,ast.Sub):return a-b
   if isinstance(n.op,ast.Mult):return a*b
   if isinstance(n.op,ast.Div):return a/b
  if isinstance(n,ast.Call) and isinstance(n.func,ast.Name) and not n.keywords:
   args=[walk(x) for x in n.args]
   if n.func.id=='exp' and len(args)==1:return args[0].exp()
   if n.func.id=='expm1' and len(args)==1:return args[0].exp()-1
  raise AssertionError('Unsupported carbon calculation expression')
 return walk(ast.parse(text,mode='eval').body)
def verify(text):
 doc=Report(text);assert doc.scripts==1 and len(doc.tables)==4
 record=json.loads(doc.payload);trials=record['trials'];assert 0<len(trials)<=30
 assert [len(t) for t in doc.tables]==[len(trials)+1,2*len(trials)+1,2*len(trials)+1,2*len(trials)+1]
 assert len(doc.articles)==48*len(trials)
 assert doc.referenceHeadings==['Susceptible reference','Persistent reference']*len(trials)
 for i,q in enumerate(trials):
  t=q['guideSeconds'];assert len(q['note'])<=4000
  if t is not None:
   assert type(t) in (int,float) and 0<=t<=180
   expected=dict(initialCarbonMg=10,days=t if t<60 else t-60 if t<120 else t-120,activity=0 if 60<=t<120 else 1,fragmentDay=.08 if t<60 else .15 if t<120 else 0,biomassYield=.4,turnoverDay=.03,capture=.9 if t<120 else .6,blankMgDay=.05 if t<120 else .15)
   for key,v in expected.items():near(q[key],D(v))
  prep=doc.tables[0][i+1];assert len(prep)==11 and prep[0]==str(i+1) and prep[10]==q['note']
  for actual,key in zip(prep[1:9],['initialCarbonMg','days','activity','fragmentDay','biomassYield','turnoverDay','capture','blankMgDay']):near(actual,D(q[key]))
  assert prep[9]==('Manual' if t is None else str(t))
  for j,(base,label) in enumerate([('.12','Susceptible reference'),('.001','Persistent reference')]):
   s=reference(q,base);c=D(q['initialCarbonMg']);row=doc.tables[1][2*i+j+1];assert len(row)==10 and row[:2]==[str(i+1),label]
   for actual,key in zip(row[2:],['kDay','dDay','coarseMgC','fineMgC','biomassMgC','respiredMgC','carbonAfterMgC','carbonResidualMgC']):near(actual,s[key],c if key=='carbonResidualMgC' else None)
   row=doc.tables[2][2*i+j+1];assert len(row)==8 and row[:2]==[str(i+1),label]
   for actual,key in zip(row[2:],['co2Mg','netCapturedMg','blankMg','grossCapturedMg','uncapturedMg','correctedCo2Mg']):near(actual,s[key])
   row=doc.tables[3][2*i+j+1];assert len(row)==7 and row[:2]==[str(i+1),label]
   for actual,key in zip(row[2:],['theoreticalCo2Mg','mineralizedPercent','apparentCapturedPercent','grossPercent','respirationMgCDay']):
    if s[key] is None:assert actual=='Undefined: no initial material carbon'
    else:near(actual,s[key])
   works=[('uptake',s['kDay'],'1/day'),('turnover',s['dDay'],'1/day'),('substrate',s['substrateMgC'],'mg C'),('coarse',s['coarseMgC'],'mg C'),('fine',s['fineMgC'],'mg C'),('consumed',s['consumedMgC'],'mg C'),('gap',abs(s['dDay']-s['kDay']),'1/day'),('convolution',s['convolutionDays'],'day'),('biomass',s['biomassMgC'],'mg C'),('respired',s['respiredMgC'],'mg C'),('co2',s['co2Mg'],'mg CO2'),('theoretical',s['theoreticalCo2Mg'],'mg CO2'),('net',s['netCapturedMg'],'mg CO2'),('blank',s['blankMg'],'mg CO2'),('gross',s['grossCapturedMg'],'mg CO2'),('uncaptured',s['uncapturedMg'],'mg CO2'),('corrected',s['correctedCo2Mg'],'mg CO2'),('mineralized',s['mineralizedPercent'],'%'),('capturedPercent',s['apparentCapturedPercent'],'%'),('grossPercent',s['grossPercent'],'%'),('respirationRate',s['respirationMgCDay'],'mg C/day'),('carbonTotal',s['carbonAfterMgC'],'mg C'),('residual',s['carbonResidualMgC'],'mg C'),('fragmented',None if not c else 100*(1-(-D(q['fragmentDay'])*D(q['days'])).exp()),'%')]
   for a,(key,value,unit) in zip(doc.articles[(i*2+j)*24:(i*2+j+1)*24],works):
    assert a['key']==key and a['strong'] and a['p'];sub,result=a['code'].split(' = ');number,u=result.split(' ',1);assert u==unit
    if value is None:assert number=='Undefined' and a['valueAttribute']=='null'
    else:
     scale=c if key=='residual' else max(s['kDay'],s['dDay']) if key=='gap' else None
     near(number,value,scale);near(a['valueAttribute'],value,scale);near(expression(sub),value,scale)
 return len(trials),len(doc.articles)
if __name__=='__main__':
 n,w=verify(open(sys.argv[1]).read());print(f'Passed {n} paired carbon HTML observations / {w} independent worked substitutions')
