"""Independent HTML, unit, provenance and 43-working reconstruction audit."""
import ast,json,sys
from decimal import Decimal as D,getcontext
from validate_precipitation_mass import reference,NUMERIC
from salt_precipitation_reference import solve
from validate_fuel_calorimetry_report import Report as BaseReport
getcontext().prec=80
class Report(BaseReport):
 def handle_starttag(self,tag,attrs):
  if tag=='script':
   a=dict(attrs);assert a.get('id')=='precipitation-mass-record-inputs';attrs=[(k,'fuel-calorimetry-record-inputs'if k=='id'else v)for k,v in attrs]
  super().handle_starttag(tag,attrs)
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
  if isinstance(n,ast.Call)and isinstance(n.func,ast.Name)and n.func.id=='sqrt'and len(n.args)==1and not n.keywords:return walk(n.args[0]).sqrt()
  raise AssertionError('Unsupported expression')
 return walk(ast.parse(text,mode='eval').body)
def near(actual,want,tol=D('3e-12')):
 a=D(str(actual));assert a.is_finite()and abs(a-want)<=max(abs(want)*D('3e-12'),tol),(str(a),str(want))
def verify(text):
 for h in ['Aim','Apparatus and reference model','Prediction and plan','Procedure','Observation tables','Formulas and worked substitutions','Result and conclusion','Assumptions and limitations']:assert f'<h2>{h}</h2>'in text
 assert 'Ksp 1.8e−10 at 25°C, true AgCl density 5.56 g/mL and gravity 9.81 m/s².'in text
 doc=Report(text);r=json.loads(doc.payload);trials=r['trials'];assert doc.scripts==1and 0<len(trials)<=30and len(doc.tables)==4and len(doc.articles)==43*len(trials)
 assert[len(t)for t in doc.tables]==[len(trials)+1,len(trials)+1,2*len(trials)+1,len(trials)+1]
 assert[len(t[0])for t in doc.tables]==[15,13,15,15]
 for t,i,v in [(0,1,'Selected boundary'),(0,2,'Tare reference'),(1,5,'Aqueous portion / g'),(1,6,'AgCl solid / g'),(2,9,'Applied tare / g'),(2,13,'Reading change / g'),(3,6,'Missing from liquid-only account / g')]:assert doc.tables[t][0][i]==v
 for i,q in enumerate(trials):
  assert set(q)==set(NUMERIC+['boundary','tareMode','guideSeconds','sequenceSeconds','note']);assert len(q['note'])<=4000;assert q['boundary']in ['whole','receiver']and q['tareMode']in ['none','empty','prepared']
  for key,(lo,hi)in zip(NUMERIC,[(20,60),(10,50),(10,50),(0,.02),(0,.02),(0,1),(0,1),(20,100),(50,250)]):assert type(q[key])in(int,float)and lo<=q[key]<=hi
  guide=q['guideSeconds'];seq=q['sequenceSeconds']
  if guide is not None:
   assert seq is None and 0<=guide<=240;index=min(1,int(guide//120));local=guide-index*120;assert q['boundary']==('whole'if index==0else'receiver')and q['tareMode']=='empty'
   for k,v in dict(receiverMl=20,silverStockMl=30,chlorideStockMl=30,silverMolL=.01,chlorideMolL=.01,receiverTareG=30,stockHardwareG=100).items():near(q[k],D(str(v)))
  elif seq is not None:assert 0<=seq<=120;local=seq
  if guide is not None or seq is not None:
   near(q['silverFraction'],D(str(max(0,min(1,(local-10)/35)))));near(q['chlorideFraction'],D(str(max(0,min(1,(local-55)/45)))))
  s=reference(q);c=solve(q);b=s['selected'];prep=doc.tables[0][i+1];assert len(prep)==15and prep[:3]==[str(i+1),q['boundary'],q['tareMode']]and prep[-1]==q['note']
  for actual,k in zip(prep[3:12],NUMERIC):near(actual,D(str(q[k])))
  for actual,v in zip(prep[12:14],[guide,seq]):
   if v is None:assert actual=='Manual'
   else:near(actual,D(str(v)))
  phase=doc.tables[1][i+1];assert len(phase)==13and phase[0]==str(i+1)
  vals=[c['silverStockRemainingMl'],c['chlorideStockRemainingMl'],c['receiverWaterG'],c['receiverIonsG'],c['receiverLiquidG'],c['precipitateG'],s['receiverPhaseSumG'],c['nominalMixtureMl'],c['aqueousMl'],c['solidMl'],c['initialIonProduct'],c['finalIonProduct']]
  # Near saturation, the reused binary64 minor-ion solver subtracts nearly equal
  # inventories. Bound tiny solid differences by stock-scale roundoff, not a
  # blanket tolerance on every small-valued quantity.
  stockRound=max(c['silverInitialMol'],c['chlorideInitialMol'])*D('3e-15')
  phaseTols=[D('3e-12')]*12;phaseTols[5]=max(D('1e-25'),stockRound*D('143.318'));phaseTols[9]=max(D('1e-25'),stockRound*D('143.318')/D('5.56'));phaseTols[10]=phaseTols[11]=D('1e-25')
  for a,v,tol in zip(phase[1:],vals,phaseTols):near(a,v,tol)
  for j,boundary in enumerate(['whole','receiver']):
   row=doc.tables[2][2*i+j+1];bb=s[boundary];assert len(row)==15and row[:3]==[str(i+1),boundary,'Yes'if boundary==q['boundary']else'No']
   for actual,key in zip(row[3:],['hardwareG','initialContentsG','contentsG','incomingG','initialGrossG','grossG','tareG','initialReadingG','readingG','displayReadingG','changeG','weightN']):near(actual,bb[key])
  row=doc.tables[3][i+1];assert len(row)==15and row[0]==str(i+1)
  for a,v in zip(row[1:10],[s['initialCompleteG'],s['reconstructedCompleteG'],D(0),D(0),s['incompleteLiquidOnlyG'],s['incompleteMissingG'],D(0),D(0),D(0)]):near(a,v)
  for actual in row[10:]:near(actual,D(0),D('1e-17'))
  na=c['silverDeliveredMol'];nb=c['chlorideDeliveredMol'];v=c['nominalMixtureL'];K=D('1.8e-10');beta=D('143.318')/D('5.56')/1000;A=1-K*beta**2;B=na+nb-2*K*v*beta;C=na*nb-K*v*v;dis=(na-nb)**2+4*K*(v-beta*na)*(v-beta*nb)
  work=[('silverInitialMol',c['silverInitialMol'],'mol'),('chlorideInitialMol',c['chlorideInitialMol'],'mol'),('silverDeliveredMl',c['silverDeliveredMl'],'mL'),('chlorideDeliveredMl',c['chlorideDeliveredMl'],'mL'),('silverDeliveredMol',na,'mol'),('chlorideDeliveredMol',nb,'mol'),('mixtureL',v,'L'),('initialQ',c['initialIonProduct'],'mol2/L2'),('beta',beta,'L/mol'),('rootA',A,'1'),('rootB',B,'mol'),('rootC',C,'mol2'),('rootD',dis,'mol2'),('solidMol',c['precipitateMol'],'mol'),('solidG',c['precipitateG'],'g'),('silverWaterG',c['silverInitialWaterG'],'g'),('chlorideWaterG',c['chlorideInitialWaterG'],'g'),('receiverWaterG',c['receiverWaterG'],'g'),('freeSilverMol',c['freeSilverMol'],'mol'),('freeChlorideMol',c['freeChlorideMol'],'mol'),('ionMassG',c['receiverIonsG'],'g'),('liquidG',c['receiverLiquidG'],'g'),('receiverPhaseG',s['receiverPhaseSumG'],'g'),('remainingStockG',s['remainingStockG'],'g'),('deliveredG',s['deliveredSolutionG'],'g'),('initialCompleteG',s['initialCompleteG'],'g'),('reconstructedG',s['reconstructedCompleteG'],'g'),('hardwareG',b['hardwareG'],'g'),('initialOnPanG',b['initialContentsG'],'g'),('incomingG',b['incomingG'],'g'),('currentOnPanG',b['contentsG'],'g'),('grossG',b['grossG'],'g'),('tareG',b['tareG'],'g'),('initialReadingG',b['initialReadingG'],'g'),('readingG',b['readingG'],'g'),('readingChangeG',b['changeG'],'g'),('weightN',b['weightN'],'N'),('liquidOnlyG',s['incompleteLiquidOnlyG'],'g'),('missingG',s['incompleteMissingG'],'g'),('completeResidualG',D(0),'g'),('receiverResidualG',D(0),'g'),('omittedResidualG',D(0),'g'),('boundaryResidualG',D(0),'g')]
  assert len(work)==43;stock=max(c['silverInitialMol'],c['chlorideInitialMol'])
  for j,(key,value,unit)in enumerate(work):
   article=doc.articles[43*i+j];assert article['key']==key and article['strong']and article['p'];sub,result=article['code'].split(' = ');visible,actualunit=result.split(' ',1);assert unit==actualunit
   tol=max(D('1e-25'),stock*D('3e-15'))if unit=='mol'else max(D('1e-30'),stock**2*D('3e-15'))if unit=='mol2'else D('1e-25')if unit=='mol2/L2'else D('3e-12')
   near(visible,value,tol);near(article['valueAttribute'],value,tol);near(expr(sub),value,tol)
 return len(trials),len(doc.articles)
if __name__=='__main__':
 n,w=verify(open(sys.argv[1]).read());print(f'Passed {n} observations / {w} independent substitutions, units and phase/boundary tables')
