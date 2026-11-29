"""Independently reconstruct physical observations and every worked calculation."""
import ast,json,sys
from decimal import Decimal as D,getcontext
from validate_polymer_network import reference,R
from validate_fuel_calorimetry_report import Report as BaseReport
getcontext().prec=80
class Report(BaseReport):
 def handle_starttag(self,tag,attrs):
  if tag=='script':
   a=dict(attrs);assert a.get('id')=='polymer-network-record-inputs';attrs=[(k,'fuel-calorimetry-record-inputs' if k=='id' else v)for k,v in attrs]
  super().handle_starttag(tag,attrs)
  if tag=='article':self.article['chain']=dict(attrs).get('data-chain')
def close(a,b,tol=D(0)):
 a=D(str(a));b=b if isinstance(b,D) else D(str(b));assert a.is_finite() and abs(a-b)<=max(abs(b)*D('3e-11'),tol,D('1e-65')),(str(a),str(b))
def expression(text):
 def walk(n):
  if isinstance(n,ast.Constant) and type(n.value)in(int,float):return D(ast.get_source_segment(text,n))
  if isinstance(n,ast.UnaryOp):return -walk(n.operand) if isinstance(n.op,ast.USub) else walk(n.operand)
  if isinstance(n,ast.BinOp):
   a,b=walk(n.left),walk(n.right)
   if isinstance(n.op,ast.Add):return a+b
   if isinstance(n.op,ast.Sub):return a-b
   if isinstance(n.op,ast.Mult):return a*b
   if isinstance(n.op,ast.Div):return a/b
  if isinstance(n,ast.Call)and isinstance(n.func,ast.Name):
   v=[walk(a)for a in n.args]
   if n.func.id=='exp':return v[0].exp()
   if n.func.id=='expm1':return v[0].exp()-1
   if n.func.id=='min':return min(v)
   if n.func.id=='max':return max(v)
  raise AssertionError(ast.dump(n))
 return walk(ast.parse(text,mode='eval').body)
TOL={'MPa':D('1e-17'),'1':D('1e-15'),'%':D('1e-13'),'J/m3':D('1e-11'),'mm':D('1e-12'),'s':D('1e-12'),'N':D('1e-18'),'MPa s':D('1e-10'),'Pa':D('1e-10'),'m2':D('1e-21'),'J/mol':D('1e-10')}
UNITS=dict(activation='J/mol',arrhenius='1',viscosity='MPa s',stress='MPa',stressPa='Pa',area='m2',force='N',totalModulus='MPa',initial='1',maxwellTime='s',retardation='s',loadTime='s',recoveryTime='s',viscous='1',strain='1',percent='%',extension='mm',length='mm',armStress='MPa',equilibriumStress='MPa',elasticStrain='1',stored='J/m3',dissipation='J/m3',work='J/m3',energyClosure='J/m3')
KEYS=['activation','arrhenius','viscosity','stress','stressPa','area','force','totalModulus','initial','maxwellTime','loadTime','recoveryTime','viscous','strain','percent','extension','length','armStress','equilibriumStress','elasticStrain','stored','dissipation','work','energyClosure']
def verify(text):
 doc=Report(text);assert doc.scripts==1 and len(doc.tables)==3;r=json.loads(doc.payload);trials=r['trials'];assert 0<len(trials)<=30 and len(doc.articles)==49*len(trials)
 assert len(doc.tables[0])==len(trials)+1 and len(doc.tables[1])==len(doc.tables[2])==2*len(trials)+1
 units=[{1:'Em / MPa',2:'Eeq / MPa',3:'ηref / MPa s',4:'Ea / kJ mol−1',5:'Temperature / K',6:'Stress amplitude / kPa',7:'Hold time / s',8:'Model time / s',9:'Gauge / mm',10:'Area / mm²'},{3:'Applied force / N',4:'Strain / 1',5:'Physical extension / mm',6:'Physical length / mm',7:'Viscous strain / 1',8:'Arm elastic strain / 1',9:'Arm stress / MPa',10:'Equilibrium stress / MPa'},{2:'η(T) / MPa s',3:'Maxwell relaxation / s',4:'Creep retardation / s',5:'External work / J m−3',6:'Stored energy / J m−3',7:'Dissipated energy / J m−3',8:'Energy residual / J m−3'}]
 for table,headers in zip(doc.tables,units):
  for col,title in headers.items():assert table[0][col]==title
 article_index=0
 for i,q in enumerate(trials):
  assert len(q['note'])<=4000 and 0<=q['elapsedSeconds']<=600
  guide=q['guideSeconds']
  if guide is not None:
   assert 0<=guide<=180
   for k,v in dict(armModulusMPa=1,networkModulusMPa=.5,viscosityRefMPaS=100,activationKJMol=30,temperatureK=333,stressKPa=.8,holdSeconds=180,gaugeLengthMm=50,areaMm2=10).items():close(q[k],v)
   time=0 if guide<15 else (guide-15)*2 if guide<105 else 180+(guide-105)*5.6;close(q['elapsedSeconds'],time,D('1e-12'))
  prep=doc.tables[0][i+1];assert len(prep)==13 and prep[0]==str(i+1) and prep[-1]==q['note']
  for a,k in zip(prep[1:11],['armModulusMPa','networkModulusMPa','viscosityRefMPaS','activationKJMol','temperatureK','stressKPa','holdSeconds','elapsedSeconds','gaugeLengthMm','areaMm2']):close(a,q[k])
  if guide is None:assert prep[11]=='Manual'
  else:close(prep[11],guide)
  s=reference({k:v for k,v in q.items() if k not in ['guideSeconds','note']})
  for j,p in enumerate(s['panels']):
   title='Terminal Maxwell reference' if j==0 else 'Cured-network reference';row=doc.tables[1][2*i+j+1];assert len(row)==11 and row[:3]==[str(i+1),title,'Loaded' if s['loaded']else'Unloaded']
   for a,v in zip(row[3:],[s['forceN'],p['strain'],p['extensionMm'],p['currentLengthMm'],p['viscousStrain'],p['armElasticStrain'],p['armStressMPa'],p['equilibriumStressMPa']]):close(a,v,D('1e-15'))
   row=doc.tables[2][2*i+j+1];assert len(row)==9 and row[:2]==[str(i+1),title]
   for a,v in zip(row[2:4],[s['viscosityMPaS'],p['maxwellRelaxationSeconds']]):close(a,v)
   if j:close(row[4],p['retardationSeconds'])
   else:assert row[4]=='Not applicable: terminal flow'
   for a,k in zip(row[5:8],['workJm3','storedEnergyJm3','dissipatedEnergyJm3']):close(a,p[k],D('1e-11'))
   close(row[8],0,D('1e-11'))
   values=dict(activation=s['activationJMol'],arrhenius=s['arrheniusExponent'],viscosity=s['viscosityMPaS'],stress=s['stressMPa'],stressPa=s['appliedStressMPa']*10**6,area=D(q['areaMm2'])/10**6,force=s['forceN'],totalModulus=p['instantaneousModulusMPa'],initial=s['stressMPa']/p['instantaneousModulusMPa'],maxwellTime=p['maxwellRelaxationSeconds'],retardation=p['retardationSeconds'],loadTime=s['loadTimeSeconds'],recoveryTime=s['recoverySeconds'],viscous=p['viscousStrain'],strain=p['strain'],percent=p['strain']*100,extension=p['extensionMm'],length=p['currentLengthMm'],armStress=p['armStressMPa'],equilibriumStress=p['equilibriumStressMPa'],elasticStrain=p['armElasticStrain'],stored=p['storedEnergyJm3'],dissipation=p['dissipatedEnergyJm3'],work=p['workJm3'],energyClosure=D(0))
   keys=KEYS.copy()
   if j:keys.insert(10,'retardation')
   for key in keys:
    a=doc.articles[article_index];article_index+=1;assert a['chain']==title and a['key']==key
    visible,unit=a['code'].split(' = ',1)[1].split(' ',1)
    assert unit==UNITS[key];tol=TOL[unit]
    close(visible,D(a['valueAttribute']))
    close(a['valueAttribute'],values[key],tol)
    arithmetic=expression(a['code'].split(' = ',1)[0]);close(a['valueAttribute'],arithmetic,tol)
 return len(trials),article_index
if __name__=='__main__':
 n,w=verify(open(sys.argv[1]).read());print(f'Passed {n} paired network observations / {w} independent worked calculations and physical/energy tables')
