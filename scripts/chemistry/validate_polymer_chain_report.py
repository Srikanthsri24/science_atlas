"""Independent paired-chain report validation, including replay of stored stochastic samples."""
import ast,bisect,json,math,sys
from validate_polymer_chain import reference,D,PI,sin,cos
from validate_fuel_calorimetry_report import Report as BaseReport
class Report(BaseReport):
 def handle_starttag(self,tag,attrs):
  if tag=='script':
   a=dict(attrs);assert a.get('id')=='polymer-chain-record-inputs';attrs=[(k,'fuel-calorimetry-record-inputs' if k=='id' else v) for k,v in attrs]
  super().handle_starttag(tag,attrs)
  if tag=='article':self.article['chain']=dict(attrs).get('data-chain')
def close(actual,expected,absolute=0):
 a=D(actual);v=expected if hasattr(expected,'is_finite') else D(expected);assert a.is_finite();tol=max(abs(v)*D('3e-11'),D(absolute),D('1e-323'));assert abs(a-v)<=tol,(str(a),str(v),str(tol))
def expression(text):
 def walk(n):
  if isinstance(n,ast.Constant) and type(n.value) in (int,float):return D(ast.get_source_segment(text,n))
  if isinstance(n,ast.Name) and n.id=='pi':return PI
  if isinstance(n,ast.UnaryOp) and isinstance(n.op,ast.USub):return -walk(n.operand)
  if isinstance(n,ast.BinOp):
   a,b=walk(n.left),walk(n.right)
   if isinstance(n.op,ast.Add):return a+b
   if isinstance(n.op,ast.Sub):return a-b
   if isinstance(n.op,ast.Mult):return a*b
   if isinstance(n.op,ast.Div):return a/b
  if isinstance(n,ast.Call) and isinstance(n.func,ast.Name) and not n.keywords:
   a=[walk(v) for v in n.args];assert len(a)==1
   if n.func.id=='exp':return a[0].exp()
   if n.func.id=='sqrt':return a[0].sqrt()
   if n.func.id=='sin':return sin(a[0])
   if n.func.id=='cos':return cos(a[0])
  raise AssertionError('Unsupported chain arithmetic')
 return walk(ast.parse(text,mode='eval').body)
def normals(seed):
 mask=4294967295;s=seed&mask;s^=s>>16;s=(s*0x7feb352d)&mask;s^=s>>15;s=(s*0x846ca68b)&mask;s^=s>>16
 while True:
  s=(1664525*s+1013904223)&mask;u=(s+.5)/4294967296
  s=(1664525*s+1013904223)&mask;v=(s+.5)/4294967296
  r=math.sqrt(-2*math.log(u));angle=2*math.pi*v;yield r*math.cos(angle);yield r*math.sin(angle)
def sample(q,n):
 horizon=float(q['horizonNs']);steps=q['sampleCount'];dt=horizon/steps;times=[i*dt for i in range(steps)]+[horizon];index=bisect.bisect_right(times,float(q['elapsedNs']))-1
 assert 0<=index<=steps
 b=float(q['segmentNm']);energy=1.380649e-23*float(q['temperatureK']);spring=3*energy/(b*1e-9)**2;friction=float(q['frictionKgS']);noise=normals(q['seed'])
 modes=[];updates=[]
 for p in range(1,n):
  lam=4*math.sin(p*math.pi/(2*n))**2;variance=b*b/(3*lam);tau=friction/(spring*lam)*1e9
  modes.append([math.sqrt(variance)*next(noise) for _ in range(3)]);updates.append((math.exp(-dt/tau),math.sqrt(variance*(-math.expm1(-2*dt/tau)))))
 modes[0][0]+=float(q['perturbationNm']);centre=[0.,0.,0.];sigma=math.sqrt(2*energy/(n*friction)*1e9*dt)
 for _ in range(index):
  for p,(decay,sd) in enumerate(updates):
   for a in range(3):modes[p][a]=decay*modes[p][a]+sd*next(noise)
  for a in range(3):centre[a]+=sigma*next(noise)
 points=[[sum(math.sqrt(2/n)*math.cos(p*math.pi*(j+.5)/n)*modes[p-1][a] for p in range(1,n)) for a in range(3)] for j in range(n)]
 mean=[sum(p[a]/n for p in points) for a in range(3)];radii=[sum((p[a]-mean[a])**2 for a in range(3)) for p in points]
 return dict(time=times[index],index=index,points=points,radii=radii,sampleRg2=sum(radii)/n,sampleRe2=sum((points[-1][a]-points[0][a])**2 for a in range(3)),sampleCentre3=sum(v*v for v in centre),sampleCentre2=sum(v*v for v in centre[:2]),centre=centre,sampleMode=modes[0][0])
WORKS=list(zip(['segment','time','thermal','spring','friction','diffusionSI','diffusion','lambda','tauSI','tau','stressTau','decay','meanMode','eqRe2','eqRg2','meanMode2','endBasis','meanRe2','meanRg2','rmsRe','rmsRg','msd3','msd2','rmsCentre','sampleRe2','sampleRg2','sampleCentre3','sampleMode','sampleCentre2','projectedRms'],['segmentM','elapsedS','thermalJ','springNPerM','totalFrictionKgS','diffusionM2S','diffusionNm2Ns','eigenvalue','amplitudeTauS','amplitudeTauNs','stressTauNs','decay','modeMeanNm','equilibriumRe2Nm2','equilibriumRg2Nm2','modeMeanSquareNm2','endpointModeDifference','meanRe2Nm2','meanRg2Nm2','rmsEndNm','rmsGyrationNm','centreMsd3DNm2','centreMsd2DNm2','centreRms3DNm','sampleRe2','sampleRg2','sampleCentre3','sampleMode','sampleCentre2','projectedRms'],['m','s','J','N/m','kg/s','m2/s','nm2/ns','1','s','ns','ns','1','nm','nm2','nm2','nm2','1','nm2','nm2','nm','nm','nm2','nm2','nm','nm2','nm2','nm2','nm','nm2','nm']))
def verify(text):
 doc=Report(text);assert doc.scripts==1 and len(doc.tables)==4;r=json.loads(doc.payload);trials=r['trials'];assert 0<len(trials)<=30
 assert len(doc.tables[0])==len(trials)+1 and len(doc.tables[1])==len(doc.tables[2])==2*len(trials)+1 and len(doc.articles)==60*len(trials)
 for table,requirements in zip(doc.tables,[{3:'Segment RMS / nm',4:'Temperature / K',5:'Bead friction / kg s−1',6:'Perturbation / nm',8:'Window / ns',10:'Requested time / ns'},{2:'Stored time / ns',4:'D / nm² ns−1',5:'Amplitude τ1 / ns',6:'First stress τ1/2 / ns',7:'Sample Rg² / nm²',8:'Expected Rg² / nm²',9:'Sample Re² / nm²',10:'Expected Re² / nm²',11:'Sample first mode x / nm',12:'Expected first mode x / nm'},{2:'Stored time / ns',3:'Centre x / nm',4:'Centre y / nm',5:'Centre z / nm',6:'Sample 3D displacement² / nm²',7:'Expected 3D MSD / nm²',8:'Sample projected XY displacement² / nm²',9:'Expected projected MSD / nm²'},{3:'Relative x / nm',4:'Relative y / nm',5:'Relative z / nm',6:'Squared distance to sample centroid / nm²'}]):
  for column,title in requirements.items():assert table[0][column]==title
 coordinate_row=1
 for i,q in enumerate(trials):
  assert type(q['referenceCount'])==int and 2<=q['referenceCount']<=60 and type(q['seed'])==int and 1<=q['seed']<=4294967295
  assert type(q['sampleCount'])==int and 1<=q['sampleCount']<=2000 and 0<q['horizonNs']<=100000 and 0<=q['elapsedNs']<=q['horizonNs'] and len(q['note'])<=4000
  guide=q['guideSeconds']
  if guide is not None:
   assert type(guide) in (int,float) and 0<=guide<=180 and q['referenceCount']==10 and q['sampleCount']==720
   for key,v in dict(beadCount=40,segmentNm=1,temperatureK=298,frictionKgS=D('1e-11'),perturbationNm=5,seed=134).items():close(q[key],v)
   s0=reference({**q,'elapsedNs':0});h=5*s0['amplitudeTauNs'];close(q['horizonNs'],h);close(q['elapsedNs'],0 if guide<15 else (D(guide)-15)/165*h)
  prep=doc.tables[0][i+1];assert len(prep)==13 and prep[0]==str(i+1) and prep[-1]==q['note']
  for actual,key in zip(prep[1:11],['referenceCount','beadCount','segmentNm','temperatureK','frictionKgS','perturbationNm','seed','horizonNs','sampleCount','elapsedNs']):close(actual,q[key])
  if guide is None:assert prep[11]=='Manual'
  else:close(prep[11],guide)
  for panel,(chain,n) in enumerate([('Reference',q['referenceCount']),('Selected',q['beadCount'])]):
   f=sample(q,n);s=reference({**q,'beadCount':n,'elapsedNs':f['time']});scale=max(1,float(q['segmentNm'])*math.sqrt(n)+float(q['perturbationNm']));tol=scale*scale*5e-12
   row=doc.tables[1][i*2+panel+1];assert len(row)==13 and row[:2]==[str(i+1),chain]
   values=[f['time'],n,s['diffusionNm2Ns'],s['amplitudeTauNs'],s['stressTauNs'],f['sampleRg2'],s['meanRg2Nm2'],f['sampleRe2'],s['meanRe2Nm2'],f['sampleMode'],s['modeMeanNm']]
   for a,v in zip(row[2:],values):close(a,v,tol if isinstance(v,float) else 0)
   row=doc.tables[2][i*2+panel+1];assert len(row)==10 and row[:2]==[str(i+1),chain]
   for a,v in zip(row[2:],[f['time'],*f['centre'],f['sampleCentre3'],s['centreMsd3DNm2'],f['sampleCentre2'],s['centreMsd2DNm2']]):close(a,v,tol)
   for j,p in enumerate(f['points']):
    row=doc.tables[3][coordinate_row];coordinate_row+=1;assert len(row)==7 and row[:3]==[str(i+1),chain,str(j+1)]
    for a,v in zip(row[3:],[*p,f['radii'][j]]):close(a,v,tol)
   expected={**s,**f,'projectedRms':s['centreMsd2DNm2'].sqrt()}
   for a,(key,field,unit) in zip(doc.articles[i*60+panel*30:i*60+panel*30+30],WORKS):
    assert a['key']==key and a['chain']==chain and a['strong'] and a['p'];sub,result=a['code'].split(' = ');number,u=result.split(' ',1);assert u==unit;v=expected[field];allowance=tol if key.startswith('sample') else 0
    close(number,v,allowance);close(a['valueAttribute'],v,allowance);close(expression(sub),v,allowance)
 assert coordinate_row==len(doc.tables[3])
 return len(trials),len(doc.articles),coordinate_row-1
if __name__=='__main__':
 n,w,c=verify(open(sys.argv[1]).read());print(f'Passed {n} paired-chain HTML observations / {w} independent worked substitutions and {c} reconstructed bead-coordinate rows')
