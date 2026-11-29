"""Independent Decimal equilibrium and stage-by-stage solute/solvent ledger."""
from decimal import Decimal as D,getcontext
import json,sys
getcontext().prec=65

def reference(raw):
 q={k:D(str(v))for k,v in raw.items()};m=q['chargeG'];w=q['waterG'];hot=q['hotC'];cold=q['coldC'];wash=q['washWaterG'];loss=q['handlingFraction'];p=q['progress'];S=lambda t:10+t/2
 dh=min(m,w*S(hot)/100);rh=m-dh;dc=min(dh,w*S(cold)/100);c=dh-dc;wl=min(c,wash*S(cold)/100);post=c-wl;hl=post*loss;rec=post-hl
 a={k:D(0)for k in ['prepDissolvedG','prepSolidG','hotResidueRemovedG','crystallizerDissolvedG','crystallizerCrystalG','motherLiquorSoluteG','filterCakeG','washLossG','handlingLossG','dryRecoveredG','prepWaterG','crystallizerWaterG','motherWaterG','washWasteWaterG','washUnusedG']};a['washUnusedG']=wash
 if p<D('.15'):
  t=20+(hot-20)*p/D('.15');a['prepDissolvedG']=min(m,w*S(t)/100);a['prepSolidG']=m-a['prepDissolvedG'];a['prepWaterG']=w
 elif p<D('.3'):
  t=hot;f=(p-D('.15'))/D('.15');a.update(prepDissolvedG=dh*(1-f),prepSolidG=rh*(1-f),hotResidueRemovedG=rh*f,crystallizerDissolvedG=dh*f,prepWaterG=w*(1-f),crystallizerWaterG=w*f)
 elif p<D('.6'):
  t=hot+(cold-hot)*(p-D('.3'))/D('.3');d=min(dh,w*S(t)/100);a.update(hotResidueRemovedG=rh,crystallizerDissolvedG=d,crystallizerCrystalG=dh-d,crystallizerWaterG=w)
 elif p<D('.75'):
  t=cold;f=(p-D('.6'))/D('.15');a.update(hotResidueRemovedG=rh,crystallizerDissolvedG=dc*(1-f),crystallizerCrystalG=c*(1-f),motherLiquorSoluteG=dc*f,filterCakeG=c*f,crystallizerWaterG=w*(1-f),motherWaterG=w*f)
 else:
  t=cold;washed=wash*min(D(1),(p-D('.75'))/D('.15'));diss=min(c,washed*S(cold)/100);remaining=c-diss;transfer=max(D(0),(p-D('.9'))/D('.1'));a.update(hotResidueRemovedG=rh,motherLiquorSoluteG=dc,motherWaterG=w,washWasteWaterG=washed,washUnusedG=wash-washed,washLossG=diss,filterCakeG=remaining*(1-transfer),handlingLossG=remaining*loss*transfer,dryRecoveredG=remaining*(1-loss)*transfer)
 return dict(hotSolubility=S(hot),coldSolubility=S(cold),hotCapacityG=w*S(hot)/100,coldCapacityG=w*S(cold)/100,hotDissolvedG=dh,hotResidueG=rh,coldDissolvedG=dc,availableCrystalG=c,washCapacityG=wash*S(cold)/100,washLossG=wl,postWashG=post,handlingLossG=hl,recoveredG=rec,unrecoveredG=m-rec,recoveryPercent=100*rec/m if m else None,crystalRecoveryPercent=100*rec/c if c else None,finalResidualG=D(0),temperatureC=t,current=a,soluteTotalG=m,waterTotalG=w+wash,soluteResidualG=D(0),waterResidualG=D(0))
def verify(rows):
 count=0
 def check(actual,want,key):
  nonlocal count
  if isinstance(want,dict):
   for k,v in want.items():check(actual[k],v,k)
  elif want is None:assert actual is None,key;count+=1
  else:
   a=D(str(actual));assert a.is_finite()and abs(a-want)<=max(abs(want)*D('5e-12'),D('5e-12')),(key,a,want);count+=1
 for row in rows:check(row['state'],reference(row['inputs']),'state')
 return count
if __name__=='__main__':
 rows=json.load(open(sys.argv[1]));print(f'Passed {len(rows)} cases / {verify(rows)} independent equilibrium and mass-account quantities')
