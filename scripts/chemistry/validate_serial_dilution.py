"""Independent80-digit staged compartment/transfer balances.

Reconstructs source concentrations iteratively from prepared amounts and
conservative mixing, rather than using the implementation's closed-form
upper-retention powers. Accounts separately for material held and in flight.
"""
from decimal import Decimal as D,getcontext
import json,sys
getcontext().prec=80

def reference(raw):
 q={k:D(str(v))for k,v in raw.items()};N=int(q['stages']);t=q['seconds'];C=q['stockM'];A=q['aliquotMl']*(1+q['biasPercent']/100);W=q['finalMl']-q['aliquotMl'];V=W+A;d=A/V;mu=q['mixCompletion'];ratio=d+(1-d)*(1-mu)
 def clip(v):return max(D(0),min(D(1),v))
 pp=[]
 for i in range(N):
  local=t-8-40*i;asp=clip((local-3)/7);release=clip((local-15)/9);arrive=clip((local-D('15.5'))/9);mix=clip((local-26)/8);pp.append(dict(local=local,aspirated=asp,released=release,arrived=arrive,mixed=mix,delivered=arrive==1,operationComplete=local>=34,tipRetired=local>=38))
 tubes=[];source=C
 for i,p in enumerate(pp):
  # Independently establish the final upper-layer concentration by moving
  # exactly the lower compartment's acquired amount out of the upper aliquot.
  totalIncoming=source*A/1000;bulkFinal=1000*totalIncoming/V;lowerFinalN=mu*bulkFinal*W/1000;upperFinalN=totalIncoming-lowerFinalN;nextSource=upperFinalN*1000/A
  arrived=A*p['arrived'];withdrawn=A*pp[i+1]['aspirated']if i+1<N else D(0);applied=mu*p['mixed'];nin=source*arrived/1000;pv=W+arrived;bulk=nin*1000/pv;lower=bulk*applied;bottomN=lower*W/1000;topBeforeN=nin-bottomN;topBefore=topBeforeN*1000/arrived if arrived else source;topV=arrived-withdrawn;topN=topBefore*topV/1000;vol=W+topV;nmol=topN+bottomN;mean=1000*nmol/vol;ideal=C*d**(i+1);nominal=C*(q['aliquotMl']/q['finalMl'])**(i+1);outN=nextSource*withdrawn/1000;observed=bulkFinal if p['delivered']else None
  tubes.append(dict(stage=i+1,progress=p,sourceM=source,arrivedMl=arrived,withdrawnMl=withdrawn,mixingApplied=applied,incomingMol=nin,preparedVolumeNowMl=pv,bulkBeforeWithdrawalM=bulk,upperBeforeWithdrawalM=topBefore,upperMl=topV,lowerMl=W,upperMol=topN,lowerMol=bottomN,volumeMl=vol,moles=nmol,meanM=mean,upperM=topBefore if topV else None,lowerM=lower,preparedPredictionM=bulkFinal,nextSamplePredictionM=nextSource,idealMixedPredictionM=ideal,nominalPredictionM=nominal,outgoingMol=outN,observedPreparedM=observed,observedNextSampleM=nextSource if withdrawn else None,concentrationFactor=source/observed if observed else None,errorFromIdealPercent=100*(observed/ideal-1)if observed is not None and ideal else None,errorFromNominalPercent=100*(observed/nominal-1)if observed is not None and nominal else None,moleResidual=D(0),volumeResidual=D(0)))
  source=nextSource
 transfers=[]
 for i,p in enumerate(pp):
  c=tubes[i]['sourceM'];asp=A*p['aspirated'];rel=A*p['released'];arr=A*p['arrived'];pip=asp-rel;flight=rel-arr
  transfers.append(dict(stage=i+1,sourceM=c,aspiratedMl=asp,releasedMl=rel,arrivedMl=arr,pipetteMl=pip,inFlightMl=flight,pipetteMol=c*pip/1000,inFlightMol=c*flight/1000,pipetteM=c if pip else None,inFlightM=c if flight else None))
 sv=100-transfers[0]['aspiratedMl'];sn=C*sv/1000;pv=sum(a['pipetteMl']for a in transfers);fv=sum(a['inFlightMl']for a in transfers);pn=sum(a['pipetteMol']for a in transfers);fn=sum(a['inFlightMol']for a in transfers);tv=sum(a['volumeMl']for a in tubes);tn=sum(a['moles']for a in tubes);iv=100+N*W;initN=C/10;end=8+40*N;duration=end+12;active=None if t<8 or t>=end else int((t-8)//40);local=None if active is None else pp[active]['local'];phase='Prepare stock and diluent'
 if t>=end:phase='Compare completed preparations'
 elif local is not None:phase='Use a fresh tip'if local<3 else'Aspirate the aliquot'if local<10 else'Lift and move the pipette'if local<15 else'Dispense and allow delivery'if local<D('24.5')else'Lift the empty tip'if local<26 else('Mixing omitted'if mu==0 else'Mix the recipient')if local<34 else'Retire the used tip'
 final=tubes[-1]['observedPreparedM']
 return dict(actualAliquotMl=A,diluentMl=W,actualPreparedMl=V,volumeRetention=d,nominalFactor=q['finalMl']/q['aliquotMl'],actualVolumeFactor=V/A,upperRetention=ratio,progress=pp,tubes=tubes,transfers=transfers,stockVolumeMl=sv,stockMoles=sn,stockM=C,pipetteMl=pv,inFlightMl=fv,pipetteMol=pn,inFlightMol=fn,pipetteM=next((a['sourceM']for a in transfers if a['pipetteMl']),None),inFlightM=next((a['sourceM']for a in transfers if a['inFlightMl']),None),tubeVolumeMl=tv,tubeMoles=tn,initialVolumeMl=iv,initialMoles=initN,currentVolumeMl=sv+tv+pv+fv,currentMoles=sn+tn+pn+fn,volumeResidualMl=D(0),moleResidual=D(0),operationEndSeconds=end,durationSeconds=duration,activeStage=None if active is None else active+1,activeLocalSeconds=local,phase=phase,completedPreparations=sum(p['operationComplete']for p in pp),usedTips=sum(p['tipRetired']for p in pp),finalObservedM=final,finalIdealMixedM=tubes[-1]['idealMixedPredictionM'],finalNominalM=tubes[-1]['nominalPredictionM'],finalVolumeFactor=(V/A)**N,finalNominalFactor=(q['finalMl']/q['aliquotMl'])**N,finalConcentrationFactor=C/final if final else None)
def close(actual,want,key=''):
 if want is None or isinstance(want,(str,bool)):assert actual==want,(key,actual,want);return
 a=D(str(actual));b=D(str(want));assert a.is_finite();floor=D('1e-25')
 if key in ('errorFromIdealPercent','errorFromNominalPercent'):floor=D('2e-10')
 if'residual'in key.lower():floor=D('3e-11')if'volume'in key.lower()else D('1e-15')
 assert abs(a-b)<=max(floor,abs(b)*D('5e-10')),(key,a,b)
def verify(rows):
 count=0
 def compare(a,b,key=''):
  nonlocal count
  if isinstance(b,dict):
   for k,v in b.items():compare(a[k],v,k)
  elif isinstance(b,list):
   assert len(a)==len(b)
   for x,y in zip(a,b):compare(x,y,key)
  else:close(a,b,key);count+=1
 for row in rows:compare(row['state'],reference(row['inputs']))
 return count
if __name__=='__main__':
 rows=json.load(open(sys.argv[1]));print(f'Passed {len(rows)} cases / {verify(rows)} independently reconstructed transfer, mixing, concentration and conservation quantities')
