"""Independent formula grammar, exact Fraction composition accounting and 90-digit numerical audit."""
import json,sys,re
from collections import Counter
from fractions import Fraction as F
from decimal import Decimal as D,getcontext
getcontext().prec=90
ATOMS={k:F(v)for k,v in {'H':'1.008','C':'12.011','O':'15.999','Na':'22.98976928','Cl':'35.45','Ca':'40.078','Cu':'63.546','S':'32.06'}.items()}
FORMULAS={'salt':'NaCl','bicarbonate':'NaHCO3','carbonate':'CaCO3','hydroxide':'Ca(OH)2','sucrose':'C12H22O11','water':'H2O','sulfate':'CuSO4','pentahydrate':'CuSO4·5H2O'}
def counts(formula):
 result=Counter()
 for group in formula.split('·'):
  match=re.fullmatch(r'(\d+)?(.+)',group);factor=int(match[1]or 1);body=match[2];tokens=re.findall(r'[A-Z][a-z]?|\d+|[()]',body);assert ''.join(tokens)==body
  def parse(i=0):
   out=Counter()
   while i<len(tokens)and tokens[i]!=')':
    item=tokens[i];i+=1
    if item=='(':
     term,i=parse(i);assert tokens[i]==')';i+=1
    else:assert item in ATOMS;term=Counter({item:1})
    coefficient=1
    if i<len(tokens)and tokens[i].isdigit():coefficient=int(tokens[i]);i+=1
    out.update({k:v*coefficient for k,v in term.items()})
   return out,i
  part,end=parse();assert end==len(tokens);result.update({k:v*factor for k,v in part.items()})
 return result
COEFFICIENTS={k:counts(v)for k,v in FORMULAS.items()};M={k:sum(ATOMS[e]*n for e,n in c.items())for k,c in COEFFICIENTS.items()};MW=2*ATOMS['H']+ATOMS['O'];TARE=F('12.5')
def encoded(v):return{'numerator':str(v.numerator),'denominator':str(v.denominator)}
def clip(v):return max(F(0),min(F(1),v))
def ramp(t,start,end):return clip((t-start)/(end-start))
def quant(mass,grid):
 q=mass/grid;whole,rem=divmod(q.numerator,q.denominator);return whole+int(2*rem>=q.denominator)
def form(key):
 entries=[dict(element=e,coefficient=n,atomicMolarGmol=ATOMS[e],contributionGmol=n*ATOMS[e])for e,n in COEFFICIENTS[key].items()]
 return dict(id=key,counts=dict(COEFFICIENTS[key]),kind='molecular'if key in ['water','sucrose']else'ionic hydrate'if key=='pentahydrate'else'ionic',entries=entries,molarMassGmol=M[key],molarMassExact=encoded(M[key]),crystalWaters=5 if key=='pentahydrate'else 0,crystalWaterMolarGmol=5*MW if key=='pentahydrate'else F(0))
def reference(raw):
 q={k:F(str(v))if k in ['massG','purity','gridG','targetMol','seconds']else v for k,v in raw.items()};key=q['specimen'];assumed=q['assumedForm'];t=q['seconds'];mass=q['massG'];p=q['purity'];g=q['gridG'];r=ramp(t,F(30),F(120));a=ramp(t-F('.8'),F(30),F(120));stock=mass*(1-r);flight=mass*(r-a);received=mass*a;pure=received*p;impurity=received-pure;n=pure/M[key];sourceN=mass*p/M[key];cw=5*MW if key=='pentahydrate'else F(0);water=pure*cw/M[key];core=pure*(M[key]-cw)/M[key];gross=TARE+received;ix=quant(gross,g);read=ix*g;net=read-TARE;assumedP=p if q['applyPurity']else F(1);nRead=net*p/M[key];nAssumed=net*assumedP/M[assumed];bias=net*(assumedP/M[assumed]-p/M[key]);relative=assumedP/p*M[key]/M[assumed]-1 if nRead>0 else None;quantBias=(net-received)*p/M[key];lo=max(F(0),net-g/2);hi=net+g/2;eligible=t>=135
 required=F(0)if q['targetMol']==0 else None if p==0 else q['targetMol']*M[key]/p;requiredNet=quant(TARE+required,g)*g-TARE if required is not None else None;requiredN=requiredNet*p/M[key]if requiredNet is not None else None
 parts=form(key)['entries'];components=[];assembled=F(0)
 for i,e in enumerate(parts):
  fraction=clip((t-(F(135)+F(35*i,len(parts))))/F(35,len(parts)));contribution=e['contributionGmol'];partMass=pure*contribution/M[key];components.append(dict(**e,massInventoryG=partMass,displayAssemblyFraction=fraction,displayContributionGmol=contribution*fraction));assembled+=contribution*fraction
 assert mass==stock+flight+received
 assert received==pure+impurity
 assert sum(c['massInventoryG']for c in components)==pure
 assert core+water==pure
 phase='Record the empty receiver tare'if t<15 else'Identify the prepared chemical form'if t<30 else'Deliver the reference specimen'if t<120 else'Finish delivery and settle the gross reading'if t<135 else'Build the formula-based molar mass'if t<170 else'Compare the stated calculation basis and target amount'
 return dict(form=form(key),assumed=form(assumed),phase=phase,releasedFraction=r,arrivedFraction=a,stockG=stock,inFlightG=flight,receivedG=received,targetComponentG=pure,unspecifiedImpurityG=impurity,referenceAmountMol=n,referenceSourceAmountMol=sourceN,referenceAmountExact=encoded(n),crystalWaterInventoryG=water,formulaCoreInventoryG=core,components=components,assembledDisplayMolarGmol=assembled,formulaDisplayComplete=t>=170,grossInventoryG=gross,readIndex=ix,grossReadPredictionG=read,netReadPredictionG=net,correctTargetReadPredictionG=net*p,assumedTargetReadPredictionG=net*assumedP,correctAmountReadPredictionMol=nRead,assumedAmountReadPredictionMol=nAssumed,basisBiasPredictionMol=bias,basisRelativeBiasPrediction=relative,quantizationBiasPredictionMol=quantBias,netMassLowPredictionG=lo,netMassHighPredictionG=hi,correctAmountLowPredictionMol=lo*p/M[key],correctAmountHighPredictionMol=hi*p/M[key],eligible=eligible,balanceDisplayG=TARE if t<15 else read if eligible else None,observedGrossG=read if eligible else None,observedNetG=net if eligible else None,observedTargetG=net*p if eligible else None,observedCorrectAmountMol=nRead if eligible else None,observedAssumedAmountMol=nAssumed if eligible else None,observedBasisBiasMol=bias if eligible else None,observedBasisRelativeBias=relative if eligible else None,observedCorrectLowMol=lo*p/M[key]if eligible else None,observedCorrectHighMol=hi*p/M[key]if eligible else None,observedQuantizationBiasMol=quantBias if eligible else None,formulaAssumptionMatches=key==assumed,purityAssumptionMatches=q['applyPurity']or p==1,requiredSpecimenG=required,requiredMassExact=encoded(required)if required is not None else None,requiredWithinRange=required is not None and required<=50,requiredResolvable=requiredNet is not None and(q['targetMol']==0 or requiredNet>0),requiredRoundedNetPredictionG=requiredNet,requiredRoundedAmountPredictionMol=requiredN,requiredAmountResidualPredictionMol=requiredN-q['targetMol']if requiredN is not None else None,materialResidualG=F(0),purityPartitionResidualG=F(0),formulaMassPartitionResidualG=F(0),hydratePartitionResidualG=F(0),durationSeconds=200)
def verify(rows):
 checked=0
 def compare(actual,want,key=''):
  nonlocal checked
  if isinstance(want,dict):
   for k,v in want.items():compare(actual[k],v,k)
  elif isinstance(want,list):
   assert len(actual)==len(want)
   for a,b in zip(actual,want):compare(a,b,key)
  elif want is None or isinstance(want,(str,bool)):assert actual==want,(key,actual,want);checked+=1
  else:
   x=D(str(actual));y=D(want.numerator)/D(want.denominator)if isinstance(want,F)else D(want);assert x.is_finite();floor=D('3e-13')if key.endswith('G')else D('2e-18');assert abs(x-y)<=max(floor,abs(y)*D('5e-11')),(key,x,y);checked+=1
 for row in rows:compare(row['state'],reference(row['inputs']))
 return checked
if __name__=='__main__':
 rows=json.load(open(sys.argv[1]));print(f'Passed {len(rows)} cases / {verify(rows)} independently reconstructed formula, purity, hydrate, target and readout quantities; exact material/element/water partitions checked')
