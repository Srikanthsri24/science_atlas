import ast,json,sys
from fractions import Fraction as F
from validate_oxygen_budget import reference,D,near
from validate_fuel_calorimetry_report import Report as BaseReport
class Report(BaseReport):
 def handle_starttag(self,tag,attrs):
  if tag=='script':
   a=dict(attrs);assert a.get('id')=='oxygen-budget-record-inputs'
   attrs=[(k,'fuel-calorimetry-record-inputs' if k=='id' else v) for k,v in attrs]
  super().handle_starttag(tag,attrs)
def expression(text):
 def walk(n):
  if isinstance(n,ast.Constant) and type(n.value) in (int,float):return F(ast.get_source_segment(text,n))
  if isinstance(n,ast.UnaryOp) and isinstance(n.op,ast.USub):return -walk(n.operand)
  if isinstance(n,ast.BinOp):
   a,b=walk(n.left),walk(n.right)
   if isinstance(n.op,ast.Add):return a+b
   if isinstance(n.op,ast.Sub):return a-b
   if isinstance(n.op,ast.Mult):return a*b
   if isinstance(n.op,ast.Div):return a/b
  if isinstance(n,ast.Call) and isinstance(n.func,ast.Name) and n.func.id=='min' and not n.keywords:return min(walk(a) for a in n.args)
  raise AssertionError('Unsupported substituted expression')
 return walk(ast.parse(text,mode='eval').body)
def verify(text):
 doc=Report(text);assert doc.scripts==1 and len(doc.tables)==5
 record=json.loads(doc.payload);trials=record['trials'];assert 0<len(trials)<=40
 assert [len(t) for t in doc.tables[:4]]==[len(trials)+1,len(trials)+1,3*len(trials)+1,len(trials)+1]
 assert len(doc.articles)==24*len(trials);vertex_row=1
 for i,q in enumerate(trials):
  v,before,after,poly,area,coverage,ratio,budget=reference(q);assert len(q['note'])<=4000
  t=q['guideSeconds'];fuel=F(str(q['fuelMmol']));oxygen=F(str(q['oxygenMmol']))
  if t is not None:
   assert type(t) in (int,float) and 0<=t<=180;tt=F(str(t));assert fuel==1
   if t<15:expected=(F(1,2)+2*tt/15,1,0,0)
   elif t<60:expected=(F(1,2),1,0,min(1,(tt-15)/30))
   elif t<110:expected=(F(3,2),0,1,max(0,min(1,(tt-70)/30)))
   elif t<165:expected=(F(3,2),F(1,2),0,max(0,min(1,(tt-120)/30)))
   else:expected=(F(5,2),1,0,min(1,(tt-165)/10))
   for key,value in zip(['oxygenMmol','co2Fraction','coFraction','conversion'],expected):near(q[key],value)
  prep=doc.tables[0][i+1];assert len(prep)==9 and prep[0]==str(i+1) and prep[8]==q['note']
  for actual,value in zip(prep[1:7],[fuel,oxygen,F(str(q['co2Fraction'])),F(str(q['coFraction'])),v['carbonFraction'],F(str(q['conversion']))]):near(actual,value)
  assert prep[7]==('Manual' if t is None else str(t))
  material=doc.tables[1][i+1];keys=['capacityMmol','extentMmol','fuelRemainingMmol','oxygenRemainingMmol','co2Mmol','coMmol','carbonMmol','waterGasMmol','oxygenUsedMmol','deltaHKJmol','releaseJ'];assert len(material)==12 and material[0]==str(i+1)
  for actual,key in zip(material[1:],keys):near(actual,v[key])
  for j,e in enumerate(['C','H','O']):
   row=doc.tables[2][i*3+j+1];assert len(row)==5 and row[:2]==[str(i+1),e];near(row[2],before[e]);near(row[3],after[e]);near(row[4],0)
  row=doc.tables[3][i+1];assert len(row)==8 and row[0]==str(i+1)
  for actual,value in zip([row[1],row[2],row[3],row[5],row[6]],[ratio,budget,v['oxygenForAllMmol'],area,coverage]):
   if value is None:assert actual=='Undefined: no prepared fuel'
   else:near(actual,value)
  selected=None if fuel==0 else oxygen>=v['oxygenForAllMmol'];assert row[4]==('Undefined: no prepared fuel' if selected is None else 'Yes' if selected else 'No')
  expected_status='undefined: no prepared fuel' if not fuel else 'no full-conversion mixture in this family' if oxygen<fuel else 'only the carbon-reference allocation' if oxygen==fuel else 'all selected allocations fit the oxygen budget' if oxygen>=2*fuel else 'restricted full-conversion allocations';assert row[7]==expected_status
  reported=doc.tables[4][vertex_row:vertex_row+len(poly)];assert len(reported)==len(poly)
  assert all(len(r)==4 and r[0]==str(i+1) for r in reported)
  for x,y in poly:assert any(abs(D(a[2])-D(x))<=abs(D(x))*D('3e-11') and abs(D(a[3])-D(y))<=abs(D(y))*D('3e-11') for a in reported)
  vertex_row+=len(poly)
  works=[('carbonFraction',v['carbonFraction'],'1'),('ratio',v['requiredRatio'],'mol/mol'),('demand',v['oxygenForAllMmol'],'mmol'),('capacity',v['capacityMmol'],'mmol'),('extent',v['extentMmol'],'mmol'),('fuelLeft',v['fuelRemainingMmol'],'mmol'),('oxygenUsed',v['oxygenUsedMmol'],'mmol'),('oxygenLeft',v['oxygenRemainingMmol'],'mmol'),('co2',v['co2Mmol'],'mmol'),('co',v['coMmol'],'mmol'),('carbon',v['carbonMmol'],'mmol'),('water',v['waterGasMmol'],'mmol'),('enthalpy',v['deltaHKJmol'],'kJ/mol'),('release',v['releaseJ'],'J'),('availableRatio',ratio,'mol/mol'),('budget',budget,'1'),('area',area,'1'),('coverage',coverage,'1'),('carbonBefore',before['C'],'mmol atoms'),('carbonAfter',after['C'],'mmol atoms'),('hydrogenBefore',before['H'],'mmol atoms'),('hydrogenAfter',after['H'],'mmol atoms'),('oxygenBefore',before['O'],'mmol atoms'),('oxygenAfter',after['O'],'mmol atoms')]
  for article,(key,value,unit) in zip(doc.articles[i*24:(i+1)*24],works):
   assert article['key']==key and article['strong'] and article['p'];sub,result=article['code'].split(' = ');number,actualunit=result.split(' ',1);assert actualunit==unit
   if value is None:assert number=='Undefined' and article['valueAttribute']=='null'
   else:near(number,value);near(article['valueAttribute'],value);near(expression(sub),value)
 assert vertex_row==len(doc.tables[4])
 return len(trials),len(doc.articles),vertex_row-1
if __name__=='__main__':
 n,w,p=verify(open(sys.argv[1]).read());print(f'Passed {n} oxygen-budget HTML observations / {w} independent workings / {p} polygon corners')
