"""Independent composition/immersion report reconstruction and unit/arithmetic audit."""
import ast,json,sys
from decimal import Decimal as D,getcontext
from validate_alloy_composition import reference,PI,cube_root
from validate_fuel_calorimetry_report import Report as BaseReport
getcontext().prec=80
class Report(BaseReport):
 def handle_starttag(self,tag,attrs):
  if tag=='script':
   a=dict(attrs);assert a.get('id')=='alloy-composition-record-inputs';attrs=[(k,'fuel-calorimetry-record-inputs'if k=='id'else v)for k,v in attrs]
  super().handle_starttag(tag,attrs)
def close(a,b,tol=D(0)):
 a=D(str(a));b=b if isinstance(b,D)else D(str(b));assert a.is_finite()and abs(a-b)<=max(abs(b)*D('3e-11'),tol,D('1e-65')),(str(a),str(b))
def expression(text):
 def walk(n):
  if isinstance(n,ast.Constant)and type(n.value)in(int,float):return D(ast.get_source_segment(text,n))
  if isinstance(n,ast.Name)and n.id=='pi':return PI
  if isinstance(n,ast.UnaryOp):return -walk(n.operand)if isinstance(n.op,ast.USub)else walk(n.operand)
  if isinstance(n,ast.BinOp):
   a,b=walk(n.left),walk(n.right)
   if isinstance(n.op,ast.Add):return a+b
   if isinstance(n.op,ast.Sub):return a-b
   if isinstance(n.op,ast.Mult):return a*b
   if isinstance(n.op,ast.Div):return a/b
  if isinstance(n,ast.Call)and isinstance(n.func,ast.Name):
   args=[walk(a)for a in n.args]
   if n.func.id=='min':return min(args)
   if n.func.id=='cbrt':return cube_root(args[0])
  raise AssertionError(ast.dump(n))
 return walk(ast.parse(text,mode='eval').body)
WORKS=[('cuMass','copperMassG','g'),('znMass','zincMassG','g'),('massPercent','massPercent','%'),('cuMol','copperMol','mol'),('znMol','zincMol','mol'),('totalMol','totalMol','mol'),('atomFraction','zincAtomFraction','1'),('cuVolume','copperReferenceVolumeMl','mL'),('znVolume','zincReferenceVolumeMl','mL'),('additiveVolume','additiveVolumeMl','mL'),('volumeFraction','zincAdditiveVolumeFraction','1'),('shape','compositionShape','1'),('multiplier','volumeMultiplier','1'),('excess','excessVolumeMl','mL'),('volume','volumeMl','mL'),('additiveDensity','additiveDensityGml','g/mL'),('chosenDensity','densityGml','g/mL'),('arithmetic','arithmeticDensityGml','g/mL'),('arithmeticError','arithmeticErrorGml','g/mL'),('radius','radiusCm','cm'),('area','areaCm2','cm2'),('cap','capFraction','1'),('subFraction','submergedFraction','1'),('subVolume','submergedMl','mL'),('initialLevel','initialLevelCm','cm'),('level','levelCm','cm'),('centre','centreYcm','cm'),('massKg','massKg','kg'),('weight','weightN','N'),('fluidMass','displacedFluidMassKg','kg'),('buoyancy','buoyancyN','N'),('tension','tensionN','N'),('reconstructed','reconstructedSubmergedMl','mL'),('partialQuotient','partialCandidateDensityGml','g/mL'),('fullDensity','hydrostaticDensityGml','g/mL'),('massClosure','zero','g'),('waterClosure','zero','mL'),('forceClosure','zero','N'),('densityClosure','densityClosure','g/mL')]
TOL={'g':D('1e-12'),'%':D('1e-12'),'mol':D('1e-14'),'1':D('1e-14'),'mL':D('1e-12'),'g/mL':D('1e-12'),'cm':D('1e-12'),'cm2':D('1e-12'),'kg':D('1e-15'),'N':D('1e-14')}
def verify(text):
 doc=Report(text);assert doc.scripts==1and len(doc.tables)==4;r=json.loads(doc.payload);trials=r['trials'];assert 0<len(trials)<=30and len(doc.articles)==39*len(trials);assert all(len(t)==len(trials)+1for t in doc.tables)
 requirements=[{1:'Total mass / g',2:'Zn mass fraction / 1',3:'Chosen β / 1',4:'Initial fluid / mL',5:'Lowering / 1'},{1:'Cu mass / g',2:'Zn mass / g',3:'Cu amount / mol',4:'Zn amount / mol',5:'Zn atom fraction / 1',6:'Additive volume / mL',7:'Chosen excess volume / mL',8:'Prepared volume / mL',9:'Additive density / g mL−1',10:'Chosen density / g mL−1',11:'Arithmetic density comparison / g mL−1'},{1:'Submerged fraction / 1',2:'Submerged volume / mL',3:'Initial level / cm',4:'Final level / cm',5:'Weight / N',6:'Buoyancy / N',7:'Tension / N',8:'Reconstructed submerged volume / mL',10:'Valid full density / g mL−1',11:'Partial quotient comparison / g mL−1'},{1:'Mass residual / g',2:'Fluid-volume residual / mL',3:'Force residual / N',4:'Full density residual / g mL−1'}]
 for table,headers in zip(doc.tables,requirements):
  for col,title in headers.items():assert table[0][col]==title
 for i,q in enumerate(trials):
  assert len(q['note'])<=4000
  for key,lo,hi in [('totalMassG',20,200),('zincMassFraction',0,1),('volumeCorrection',-.04,.04),('waterMl',120,180),('lowering',0,1.2)]:assert type(q[key])in(int,float)and lo<=q[key]<=hi
  guide=q['guideSeconds'];seq=q['sequenceSeconds']
  if guide is not None:
   assert seq is None and 0<=guide<=180
   for k,v in dict(totalMassG=100,zincMassFraction=.3,volumeCorrection=0,waterMl=150).items():close(q[k],v)
   expected=0if guide<15else min(1.1,(guide-15)/120*1.1);close(q['lowering'],expected)
  if seq is not None:assert 0<=seq<=120;close(q['lowering'],min(1.1,seq/90*1.1))
  prep=doc.tables[0][i+1];assert len(prep)==9and prep[0]==str(i+1)and prep[-1]==q['note']
  for actual,key in zip(prep[1:6],['totalMassG','zincMassFraction','volumeCorrection','waterMl','lowering']):close(actual,q[key])
  for actual,value in zip(prep[6:8],[guide,seq]):
   if value is None:assert actual=='Manual'
   else:close(actual,value)
  s=reference({k:q[k]for k in ['totalMassG','zincMassFraction','volumeCorrection','waterMl','lowering']});s.update(massPercent=D(q['zincMassFraction'])*100,zero=D(0),densityClosure=D(0)if s['fullySubmerged']else None)
  row=doc.tables[1][i+1];assert len(row)==12and row[0]==str(i+1)
  for actual,key in zip(row[1:],['copperMassG','zincMassG','copperMol','zincMol','zincAtomFraction','additiveVolumeMl','excessVolumeMl','volumeMl','additiveDensityGml','densityGml','arithmeticDensityGml']):close(actual,s[key],D('1e-12'))
  row=doc.tables[2][i+1];assert len(row)==12and row[0]==str(i+1)
  for actual,key in zip(row[1:9],['submergedFraction','submergedMl','initialLevelCm','levelCm','weightN','buoyancyN','tensionN','reconstructedSubmergedMl']):close(actual,s[key],D('1e-12'))
  assert row[9]==('Yes'if s['fullySubmerged']else'No')
  for actual,key in zip(row[10:],['hydrostaticDensityGml','partialCandidateDensityGml']):
   if s[key]is None:assert actual=='Undefined'
   else:close(actual,s[key],D('1e-12'))
  row=doc.tables[3][i+1];assert len(row)==5and row[0]==str(i+1)
  for actual,tol in zip(row[1:4],[D('1e-12'),D('1e-12'),D('1e-14')]):close(actual,0,tol)
  if s['fullySubmerged']:close(row[4],0,D('1e-12'))
  else:assert row[4]=='Undefined'
  for j,(key,field,unit)in enumerate(WORKS):
   a=doc.articles[39*i+j];assert a['key']==key and a['strong']and a['p'];sub,result=a['code'].split(' = ');visible,actualunit=result.split(' ',1);assert actualunit==unit;value=s[field]
   if value is None:assert visible=='Undefined'and a['valueAttribute']=='null'and sub.startswith('Undefined:')
   else:close(visible,value,TOL[unit]);close(a['valueAttribute'],value,TOL[unit]);close(expression(sub),value,TOL[unit])
 return len(trials),len(doc.articles)
if __name__=='__main__':
 n,w=verify(open(sys.argv[1]).read());print(f'Passed {n} alloy observations / {w} independent formula substitutions, units and four physical tables')
