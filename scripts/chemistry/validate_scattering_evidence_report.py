"""Independent HTML, physical/guide provenance, power/mass tables and40 workings."""
from html.parser import HTMLParser
import json,sys,ast
from validate_scattering_evidence import reference,close,D,PI
class Report(HTMLParser):
 def __init__(self,text):
  super().__init__();self.tables=[];self.row=None;self.cell=None;self.articles=[];self.article=None;self.capture=None;self.payload='';self.script=False;self.scripts=0;self.feed(text)
 def handle_starttag(self,tag,attrs):
  if tag=='table':self.tables.append([])
  if tag=='tr':self.row=[]
  if tag in ('td','th'):self.cell=''
  if tag=='article':self.article={}
  if self.article is not None and tag in ('h4','p','code'):self.capture=tag;self.article[tag]=''
  if tag=='script':self.scripts+=1;assert dict(attrs)=={'type':'application/json','id':'scattering-evidence-record-inputs'};self.script=True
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
  if isinstance(n,ast.Call)and isinstance(n.func,ast.Name)and not n.keywords:
   args=[walk(a)for a in n.args]
   if n.func.id=='min':return min(args)
   if n.func.id=='max':return max(args)
   if n.func.id=='expm1'and len(args)==1:return args[0].exp()-1
  raise AssertionError('Unsupported substitution expression')
 return walk(ast.parse(text,mode='eval').body)
KEYS=['radiusUm','particleDensityKgM3','viscosityMpaS','massMg','scatteringPerMg','sourceMw','collectionFraction','backgroundUw','beamCentreMm','seconds']
def verify(text):
 for h in ['Aim and apparatus','Prediction and plan','Procedure and precautions','Observations','Formula substitution and calculations','Result and conclusion','Assumptions and limitations']:assert f'<h2>{h}</h2>'in text
 doc=Report(text);r=json.loads(doc.payload);trials=r['trials'];assert doc.scripts==1 and 0<len(trials)<=30;assert len(doc.tables)==3 and [len(t)for t in doc.tables]==[len(trials)+1,len(trials)+1,2*len(trials)+1];assert [len(t[0])for t in doc.tables]==[15,12,14];assert len(doc.articles)==40*len(trials)
 assert doc.tables[0][0][10]=='Physical time / s'and doc.tables[2][0][6]=='Source-normalized observation / 1'
 def cell(a,b,key):
  if b is None:assert a=='Undefined'
  else:close(a,b,key)
 for i,q in enumerate(trials):
  assert set(q)==set(KEYS+['guideSeconds','sequenceSeconds','sequenceTargetSeconds','note']);assert isinstance(q['note'],str)and len(q['note'])<=4000
  for key,(low,high)in zip(KEYS,[(2,10),(1000,2500),(.8,2),(0,2),(0,10),(0,20),(.01,.1),(0,5),(10,90),(0,3600)]):assert type(q[key])in(int,float)and low<=q[key]<=high
  guide=q['guideSeconds'];seq=q['sequenceSeconds'];target=q['sequenceTargetSeconds']
  if guide is not None:
   assert seq is None and target is None and type(guide)in(int,float)and 0<=guide<=240;t=D(str(guide));base=dict(radiusUm=5,particleDensityKgM3=2000,viscosityMpaS=1,massMg=1,scatteringPerMg=10,sourceMw=10,collectionFraction=.02,backgroundUw=1,beamCentreMm=50,seconds=0)
   if t>=210:base['seconds']=1800
   elif t>=180:base.update(seconds=900,beamCentreMm=20+(t-180)*2)
   elif t>=150:base.update(particleDensityKgM3=1000,seconds=(t-150)*60)
   elif t>=30:base['seconds']=min(D(1800),(t-30)*18)
   for k,v in base.items():close(q[k],D(str(v)),k)
  elif seq is not None:
   assert type(seq)in(int,float)and type(target)in(int,float)and 0<=seq<=120and 0<=target<=3600;close(q['seconds'],D(str(seq))*D(str(target))/120,'seconds')
  else:assert target is None
  s=reference({k:q[k]for k in KEYS});prep=doc.tables[0][i+1];assert len(prep)==15 and prep[0]==str(i+1)and prep[-1]==q['note']
  for a,k in zip(prep[1:11],KEYS):close(a,D(str(q[k])),k)
  for a,b in zip(prep[11:14],[guide,seq,target]):
   if b is None:assert a=='Manual'
   else:close(a,D(str(b)),'provenance')
  row=doc.tables[1][i+1];assert len(row)==12and row[0]==str(i+1)
  for a,k in zip(row[1:],['velocityMps','reynolds','driftMm','suspendedHeightMm','suspendedMg','settledMg','massResidualMg','occupiedLengthMm','beamOccupied','particleVolumeFraction','settlingTimeSeconds']):cell(a,s[k],k)
  for j,key in enumerate(['persistent','settling']):
   a=s[key];row=doc.tables[2][2*i+j+1];assert len(row)==14and row[:2]==[str(i+1),key];values=[a['occupied'],s['muPerM'],s['opticalDepth']]+[a[k]for k in ['transmission','observedTransmission','directMw','divertedMw','sideSignalUw','rawSideUw','correctedSideUw','uncollectedMw','energyResidualMw']]
   for actual,want in zip(row[2:],values):cell(actual,want,'optics')
  workingKeys=['radiusM','diameterM','viscosityPas','densityContrast','velocityMps','reynolds','driftMm','suspendedHeightMm','beamLowMm','beamHighMm','occupiedLengthMm','beamOccupied','muPerM','opticalDepth','scatteredFraction','suspendedMg','settledMg','massResidualMg','particleVolumeFraction','particleVolumeM3','initialCount','settlingTimeSeconds'];values=[s[k]for k in workingKeys]
  units=['m','m','Pa s','kg m⁻³','m s⁻¹','1','mm','mm','mm','mm','mm','1','m⁻¹','1','1','mg','mg','mg','1','m³','1','s']
  for key in ['persistent','settling']:
   a=s[key];opticalKeys=['occupied','transmission','directMw','divertedMw','sideSignalUw','rawSideUw','correctedSideUw','uncollectedMw','energyResidualMw'];values.extend(a[k]for k in opticalKeys);workingKeys.extend(opticalKeys);units+=['1','1','mW','mW','µW','µW','µW','mW','mW']
  assert len(values)==len(units)==40
  for j,(want,unit)in enumerate(zip(values,units)):
   article=doc.articles[40*i+j];assert article['h4']and article['p'];sub,out=article['code'].split(' = ');result,actualunit=out.split(' ',1);assert actualunit==unit
   if want is None:assert sub=='undefined'and result=='Undefined'
   else:close(result,want,workingKeys[j]);close(expr(sub),want,workingKeys[j])
 return len(trials),len(doc.articles)
if __name__=='__main__':
 n,w=verify(open(sys.argv[1]).read());print(f'Passed {n} observations / {w} independent substitutions, units, timing and paired detector workings')
