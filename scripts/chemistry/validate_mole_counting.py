"""Independent Fraction transfer/inverse-molar-mass reconstruction, exact SI integer and 90-digit comparisons."""
import json,sys
from fractions import Fraction as F
from decimal import Decimal as D,getcontext
getcontext().prec=90
NA=602214076000000000000000
M={k:F(v)for k,v in {'copper':'63.546','carbon':'12.011','water':'18.015','salt':'58.43976928'}.items()}
mult={'copper':[('Cu',1,'Cu nuclei')],'carbon':[('C',1,'C nuclei')],'water':[('H',2,'H nuclei'),('O',1,'O nuclei')],'salt':[('Na',1,'Na⁺ ions / Na nuclei'),('Cl',1,'Cl⁻ ions / Cl nuclei')]}
def phase_fraction(t):
 if t<=30:return F(0)
 if t>=110:return F(1)
 return (t-30)/80
def quant(mass,grid):
 quotient=mass/grid;whole,rem=divmod(quotient.numerator,quotient.denominator)
 return whole+int(2*rem>=quotient.denominator)
def encoded(x):return {'numerator':str(x.numerator),'denominator':str(x.denominator)}
def reference(raw):
 q={k:F(str(v))if k in ['massG','amountMol','gridG','seconds']else v for k,v in raw.items()};t=q['seconds'];r=phase_fraction(t);arrival=phase_fraction(t-F('0.75'));eligible=t>=125;samples=[]
 for i,key in enumerate([q['materialA'],q['materialB']]):
  # Start from an amount and multiply by the reference mass per entity; transfer follows received amount.
  mol=q['massG']/M[key]if q['comparison']=='equal-mass'else q['amountMol'];source=mol*M[key];stock=source*(1-r);flight=source*(r-arrival);receivedMol=mol*arrival;received=receivedMol*M[key];count=receivedMol*NA;gross=20+received;ix=quant(gross,q['gridG']);read=ix*q['gridG'];net=read-20;readMol=net/M[key];readCount=readMol*NA;lo=max(F(0),net-q['gridG']/2);hi=net+q['gridG']/2;factor=sum(n for _,n,_ in mult[key]);nuclei=count*factor
  assert source==stock+flight+received
  assert mol==stock/M[key]+flight/M[key]+receivedMol
  assert count==received*F(NA)/M[key]
  assert sum(count*n for _,n,_ in mult[key])==nuclei
  samples.append(dict(reference='A'if i==0 else'B',materialId=key,molarMassGmol=M[key],sourceMassG=source,sourceAmountMol=mol,sourceEntityEstimate=mol*NA,sourceEntityExact=encoded(mol*NA),stockG=stock,inFlightG=flight,receivedG=received,currentAmountMol=receivedMol,currentEntityEstimate=count,currentEntityExact=encoded(count),grossInventoryG=gross,readIndex=ix,roundedGrossPredictionG=read,netPredictionG=net,readAmountPredictionMol=readMol,readEntityPrediction=readCount,readEntityExactPrediction=encoded(readCount),massRoundoffG=read-gross,massLowG=lo,massHighG=hi,amountLowPredictionMol=lo/M[key],amountHighPredictionMol=hi/M[key],countLowPrediction=lo*NA/M[key],countHighPrediction=hi*NA/M[key],observedGrossG=read if eligible else None,observedNetG=net if eligible else None,observedAmountMol=readMol if eligible else None,observedEntityEstimate=readCount if eligible else None,observedCountLow=lo*NA/M[key]if eligible else None,observedCountHigh=hi*NA/M[key]if eligible else None,balanceDisplayG=F(20)if t<15 else read if eligible else None,observedEligible=eligible,nucleiPerSpecifiedEntity=factor,currentNucleiEstimate=nuclei,currentIonsEstimate=nuclei if key=='salt'else None,constituents=[dict(symbol=symbol,multiplicity=n,label=label,currentCountEstimate=count*n,sourceCountEstimate=mol*NA*n,observedCountEstimate=readCount*n if eligible else None)for symbol,n,label in mult[key]],massResidualG=F(0),amountResidualMol=F(0),countFromMassResidual=F(0),sourceZero=source==0))
 a,b=samples;ratio=a['sourceAmountMol']/b['sourceAmountMol']if b['sourceAmountMol']>0 else None;observedRatio=a['readAmountPredictionMol']/b['readAmountPredictionMol']if eligible and b['readAmountPredictionMol']>0 else None
 phase='Record the empty receiver tare'if t<15 else'Inspect the pure reference stocks'if t<30 else'Transfer pure reference material'if t<110 else'Finish delivery and settle the balances'if t<125 else'Convert observed mass to amount'if t<145 else'Specify and inspect the elementary entity'if t<165 else'Compare specified-entity estimates'
 return dict(phase=phase,releasedFraction=r,arrivedFraction=arrival,eligible=eligible,samples=samples,referenceEntityRatio=ratio,observedEntityRatio=observedRatio,equalAmountReference=q['comparison']=='equal-amount'and q['amountMol']>0,avogadroExact=str(NA),avogadroPerMol=NA,durationSeconds=180,totalMassG=a['sourceMassG']+b['sourceMassG'])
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
   x=D(str(actual));y=D(want.numerator)/D(want.denominator)if isinstance(want,F)else D(want)
   assert x.is_finite();floor=D('3e-13')if key.endswith('G')else D('2e-18');assert abs(x-y)<=max(floor,abs(y)*D('5e-11')),(key,x,y);checked+=1
 for row in rows:compare(row['state'],reference(row['inputs']))
 return checked
if __name__=='__main__':
 rows=json.load(open(sys.argv[1]));print(f'Passed {len(rows)} cases / {verify(rows)} independent quantities and exact numerator/denominator strings; mass, amount, SI count and constituent accounts checked')
