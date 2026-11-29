"""Independent exact Fraction mass shares, rounding-cell corners and90-digit comparisons."""
import json,sys
from fractions import Fraction as F
from decimal import Decimal as D,getcontext
getcontext().prec=90
Cu=F('63.546');O=F('15.999');H=F('1.008');M=Cu+O;MW=2*H+O;FCu=Cu/M;FO=O/M
ONE=F(1);ZERO=F(0)
def ramp(t,start,end):return max(ZERO,min(ONE,(t-start)/(end-start)))
def round_index(mass,grid):
 v=mass/grid;whole,remainder=divmod(v.numerator,v.denominator);return whole+(2*remainder>=v.denominator)
def sample(mass,target,p,arrival,eta,grid,t,ident):
 a=p*target;CuMass=mass*a*FCu;oxygen=mass*a*FO;unreacted=mass*(1-a);residue=mass-oxygen;hydrogen=oxygen*2*H/O;produced=oxygen+hydrogen;arrived=mass*arrival*target*FO*MW/O;collected=arrived*eta;escaped=arrived-collected;flight=produced-arrived;predictedCu=mass*target*FCu;predictedUnreacted=mass*(1-target);predictedResidue=mass-mass*target*FO;gross0=10+mass;grossNow=10+residue;grossEnd=10+predictedResidue;i0=round_index(gross0,grid);iF=round_index(grossEnd,grid);tare=round_index(F(10),grid);initialRead=i0*grid;finalRead=iF*grid;loss=(i0-iF)*grid;residueRead=(iF-tare)*grid;ratio=F(iF-tare,i0-iF)if i0>iF else None
 # Enumerate correlated reading-cell corners rather than reusing the implementation's extrema formula.
 ratios=[];unbounded=False
 for initialError in [-grid/2,grid/2]:
  for finalError in [-grid/2,grid/2]:
   possibleResidue=max(ZERO,finalRead+finalError-10);possibleLoss=initialRead+initialError-finalRead-finalError
   if possibleLoss<=0:unbounded=True
   else:ratios.append(possibleResidue/possibleLoss)
 low=min(ratios);high=None if unbounded else max(ratios);eligible=t>=195;has=mass>0;complete=target==1;trapI=round_index(20+collected,grid);trapRead=trapI*grid;trapGain=(trapI-round_index(F(20),grid))*grid;trapO=trapGain*O/MW;compatible=ratio is not None and low<=Cu/O and(high is None or Cu/O<=high)
 # Element amounts: inlet CuO and reacted hydrogen versus residue and all produced water.
 assert mass/M==CuMass/Cu+unreacted/M
 assert mass/M==unreacted/M+produced/MW
 assert hydrogen/H==2*produced/MW
 assert mass+hydrogen==residue+collected+flight+escaped
 interpretation='Final cooled weighing has not occurred'if not eligible else'Blank: no sample composition can be inferred'if not has else'Mixed Cu/CuO residue: a Cu-only inference is invalid'if not complete else'Readout grid does not resolve oxygen loss'if ratio is None else'Complete reference: compare the ratio with its readout bounds'
 return dict(id=ident,initialMassG=mass,targetCompletion=target,reductionFraction=a,initialOxideMol=mass/M,extentMol=mass*a/M,copperG=CuMass,unreactedOxideG=unreacted,residueG=residue,oxygenRemovedG=oxygen,hydrogenConsumedG=hydrogen,waterProducedG=produced,waterArrivedG=arrived,waterCollectedG=collected,waterInFlightG=flight,waterEscapedG=escaped,predictedFinalCopperG=predictedCu,predictedFinalUnreactedG=predictedUnreacted,predictedFinalResidueG=predictedResidue,initialGrossG=gross0,currentGrossG=grossNow,predictedFinalGrossG=grossEnd,initialIndex=i0,predictedFinalIndex=iF,tareIndex=tare,lossIndex=i0-iF,residueIndex=iF-tare,initialReadG=initialRead,predictedFinalReadG=finalRead,predictedResidueReadG=residueRead,predictedOxygenReadG=loss,initialRoundoffG=initialRead-gross0,predictedFinalRoundoffG=finalRead-grossEnd,predictedApparentRatio=ratio,predictedRatioLow=low,predictedRatioHigh=high,finalObservedG=finalRead if eligible else None,observedOxygenLossG=loss if eligible else None,observedResidueG=residueRead if eligible else None,observedApparentRatio=ratio if eligible else None,observedRatioLow=low if eligible else None,observedRatioHigh=high if eligible else None,ratioUpperUnbounded=eligible and high is None,modelReactedCuORatio=Cu/O if mass*a>0 else None,hasSample=has,modelComplete=complete,cuOnlyResidueAssumptionValid=has and complete,observedCompositionEligible=eligible and has and complete and ratio is not None,readingsAdmitReference=compatible if eligible and has and ratio is not None else None,currentBalanceReadG=initialRead if t<15 else finalRead if eligible else None,trapIndex=trapI,trapReadG=trapRead,trapGainReadG=trapGain,observedTrapReadG=trapRead if eligible else None,observedTrapGainG=trapGain if eligible else None,observedTrapOxygenEstimateG=trapO if eligible else None,captureCorrectedTrapOxygenG=trapO/eta if eligible and eta>0 else None,massResidualG=ZERO,waterResidualG=ZERO,oxygenMassDifferenceResidualG=ZERO,reactionMassResidualG=ZERO,interpretation=interpretation)
def reference(raw):
 q={k:F(str(v))for k,v in raw.items()};t=q['seconds'];p=ramp(t,45,125);a=ramp(t-2,45,125);samples=[sample(q['massAG'],ONE,p,a,q['captureFraction'],q['gridG'],t,'A'),sample(q['massBG'],q['completionB'],p,a,q['captureFraction'],q['gridG'],t,'B')];phase='Record initial cooled masses'if t<15 else'Place boats in the reference tubes'if t<30 else'Warm the virtual reference'if t<45 else'Reduce the prescribed oxide fraction'if t<125 else'Cool the reference and finish collection'if t<165 else'Return cooled boats to the balances'if t<185 else'Allow the mass readouts to settle'if t<195 else'Record final cooled masses'
 return dict(phase=phase,cooled=t<30 or t>=165,finalWeighEligible=t>=195,boatOnBalance=t<15 or t>=185,reactionProgress=p,waterArrivalProgress=a,samples=samples,trueCuORatio=Cu/O,copperMassFraction=FCu,oxygenMassFraction=FO,durationSeconds=220,totalOxideInitialG=q['massAG']+q['massBG'],totalCopperG=sum(s['copperG']for s in samples),totalWaterProducedG=sum(s['waterProducedG']for s in samples),totalCollectedG=sum(s['waterCollectedG']for s in samples))
def verify(rows):
 n=0
 def compare(a,b,key=''):
  nonlocal n
  if isinstance(b,dict):
   for k,v in b.items():compare(a[k],v,k)
  elif isinstance(b,list):
   assert len(a)==len(b)
   for x,y in zip(a,b):compare(x,y,key)
  elif b is None or isinstance(b,(str,bool)):assert a==b,(key,a,b);n+=1
  else:
   actual=D(str(a));want=D(b.numerator)/D(b.denominator)if isinstance(b,F)else D(b);assert actual.is_finite();floor=D('3e-13')if key.endswith('G')else D('2e-18');assert abs(actual-want)<=max(floor,abs(want)*D('5e-11')),(key,actual,want);n+=1
 for row in rows:compare(row['state'],reference(row['inputs']))
 return n
if __name__=='__main__':
 rows=json.load(open(sys.argv[1]));print(f'Passed {len(rows)} cases / {verify(rows)} independently reconstructed mass, quantization and ratio-bound quantities; Cu/O/H balances checked exactly')
