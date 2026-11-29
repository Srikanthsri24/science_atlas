import ast,json,sys
from validate_carbon_adsorption import reference,D,near
from validate_fuel_calorimetry_report import Report as BaseReport
class Report(BaseReport):
 def handle_starttag(self,tag,attrs):
  if tag=='script':
   a=dict(attrs);assert a.get('id')=='carbon-adsorption-record-inputs';attrs=[(k,'fuel-calorimetry-record-inputs' if k=='id' else v) for k,v in attrs]
  super().handle_starttag(tag,attrs)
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
   if n.func.id=='sqrt' and len(args)==1:return args[0].sqrt()
   if n.func.id=='pow' and len(args)==2 and args[0]>0:return (args[0].ln()*args[1]).exp()
  raise AssertionError('Unsupported adsorption calculation expression')
 return walk(ast.parse(text,mode='eval').body)
def verify(text):
 doc=Report(text);assert doc.scripts==1 and len(doc.tables)==4
 r=json.loads(doc.payload);trials=r['trials'];assert 0<len(trials)<=30
 assert all(len(table)==len(trials)+1 for table in doc.tables);assert len(doc.articles)==30*len(trials)
 for i,q in enumerate(trials):
  s=reference(q);t=q['guideSeconds'];assert len(q['note'])<=4000
  if t is not None:
   assert type(t) in (int,float) and 0<=t<=180;tt=D(t)
   minutes=min(D(30),max(D(0),(tt-5)/2)) if t<65 else D(30) if t<150 else min(D(30),(tt-150)*2)
   transfer=D(0) if t<65 else (tt-65)/50 if t<115 else D(1) if t<130 else (tt-130)/20 if t<150 else D(0) if t<165 else (tt-165)/15
   expected=dict(volumeMl=250,initialMgL=40,carbonG=0 if 130<=t<150 else 2 if t>=150 else D('.5'),capacityMgG=20,affinityLMg=D('.04'),rateMin=D('.12'),minutes=minutes,transfer=transfer)
   for key,value in expected.items():near(q[key],D(value))
  prep=doc.tables[0][i+1];assert len(prep)==11 and prep[0]==str(i+1) and prep[10]==q['note']
  for actual,key in zip(prep[1:9],['volumeMl','initialMgL','carbonG','capacityMgG','affinityLMg','rateMin','minutes','transfer']):near(actual,D(q[key]))
  assert prep[9]==('Manual' if t is None else str(t))
  groups=[['initialDyeMg','siteCapacityMg','equilibriumMgL','equilibriumAdsorbedMg','equilibriumDissolvedMg','adsorbedMg','dissolvedMg','concentrationMgL','loadingMgG','occupiedFraction','removalPercent'],['donorMl','receiverMl','donorCarbonG','filterCarbonG','donorDissolvedMg','receiverDissolvedMg','donorAdsorbedMg','filterAdsorbedMg','dyeAfterMg','dyeResidualMg'],['filtrateMgL','absorbance','transmissionPercent']]
  for table,keys in zip(doc.tables[1:],groups):
   row=table[i+1];assert len(row)==len(keys)+1 and row[0]==str(i+1)
   for actual,key in zip(row[1:],keys):
    if s[key] is None:
     why='no carbon' if key=='loadingMgG' else 'no site capacity' if key=='occupiedFraction' else 'no initial dye' if key=='removalPercent' else 'no clear filtrate';assert actual=='Undefined: '+why
    else:near(actual,s[key],s['initialDyeMg'] if key=='dyeResidualMg' else None)
  works=[('volume','volumeL','L'),('initial','initialDyeMg','mg'),('capacity','siteCapacityMg','mg'),('quadraticA','quadraticA','L2/mg'),('quadraticB','quadraticB','L'),('discriminant','discriminant','L2'),('equilibrium','equilibriumMgL','mg/L'),('equilibriumAdsorbed','equilibriumAdsorbedMg','mg'),('equilibriumDissolved','equilibriumDissolvedMg','mg'),('approach','approach','1'),('survival','survival','1'),('adsorbed','adsorbedMg','mg'),('dissolved','dissolvedMg','mg'),('concentration','concentrationMgL','mg/L'),('donorVolume','donorMl','mL'),('receiverVolume','receiverMl','mL'),('donorDissolved','donorDissolvedMg','mg'),('receiverDissolved','receiverDissolvedMg','mg'),('donorCarbon','donorCarbonG','g'),('filterCarbon','filterCarbonG','g'),('donorAdsorbed','donorAdsorbedMg','mg'),('filterAdsorbed','filterAdsorbedMg','mg'),('total','dyeAfterMg','mg'),('residual','dyeResidualMg','mg'),('loading','loadingMgG','mg/g'),('coverage','occupiedFraction','1'),('removal','removalPercent','%'),('filtrate','filtrateMgL','mg/L'),('absorbance','absorbance','1'),('transmission','transmissionPercent','%')]
  for a,(key,statekey,unit) in zip(doc.articles[i*30:(i+1)*30],works):
   assert a['key']==key and a['strong'] and a['p'];sub,result=a['code'].split(' = ');number,u=result.split(' ',1);assert u==unit;value=s[statekey]
   if value is None:assert number=='Undefined' and a['valueAttribute']=='null'
   else:
    scale=s['initialDyeMg'] if key=='residual' else s['volumeL']+D(q['affinityLMg'])*(s['siteCapacityMg']+s['initialDyeMg']) if key=='quadraticB' else None
    near(number,value,scale);near(a['valueAttribute'],value,scale);near(expression(sub),value,scale)
 return len(trials),len(doc.articles)
if __name__=='__main__':
 n,w=verify(open(sys.argv[1]).read());print(f'Passed {n} adsorption HTML observations / {w} independent worked substitutions')
