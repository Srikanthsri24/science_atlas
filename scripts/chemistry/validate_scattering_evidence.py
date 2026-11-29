"""Independent80-digit finite-column, finite-band and optical-energy reference."""
from decimal import Decimal as D,getcontext
import json,sys
getcontext().prec=80
PI=D('3.141592653589793238462643383279502884197169399375105820974944592307816406286')
def reference(raw):
 q={k:D(str(v))for k,v in raw.items()};r=q['radiusUm']/10**6;diam=2*r;eta=q['viscosityMpaS']/1000;delta=q['particleDensityKgM3']-1000;v=2*r*r*delta*D('9.81')/(9*eta);re=1000*v*diam/eta;drift=v*q['seconds']*1000;fraction=min(D(1),drift/100);height=100*(1-fraction);susp=q['massMg']*(1-fraction);settled=q['massMg']-susp;low=q['beamCentreMm']-5;high=q['beamCentreMm']+5;overlap=D(0)if q['massMg']==0 else max(D(0),min(high,height)-low);occupied=overlap/10;mu=q['massMg']*q['scatteringPerMg'];tau=mu/D(100);scattered=1-(-tau).exp();volume=4*PI*r*r*r/3;mass=q['massMg']/10**6;count=mass/(q['particleDensityKgM3']*volume)
 def optical(f):
  # Directly integrate clear and occupied ray groups, independently of the TS complement form.
  trans=(1-f)+f*(-tau).exp();div=f*(1-(-tau).exp());direct=q['sourceMw']*trans;divPower=q['sourceMw']*div;side=divPower*q['collectionFraction'];signal=1000*side;uncollected=divPower*(1-q['collectionFraction']);raw=signal+q['backgroundUw'];return dict(occupied=f,transmission=trans,divertedFraction=div,directMw=direct,divertedMw=divPower,sideMw=side,sideSignalUw=signal,uncollectedMw=uncollected,rawSideUw=raw,correctedSideUw=signal,observedTransmission=None if q['sourceMw']==0 else trans,energyResidualMw=D(0))
 return dict(radiusM=r,diameterM=diam,viscosityPas=eta,densityContrast=delta,velocityMps=v,reynolds=re,driftMm=drift,suspendedHeightMm=height,beamLowMm=low,beamHighMm=high,occupiedLengthMm=overlap,beamOccupied=occupied,muPerM=mu,opticalDepth=tau,scatteredFraction=scattered,particleVolumeM3=volume,initialMassKg=mass,particleVolumeFraction=mass/q['particleDensityKgM3']/D('.00001'),initialCount=count,suspendedCount=count*(1-fraction),settlingTimeSeconds=None if v==0 or q['massMg']==0 else D('.1')/v,suspendedMg=susp,settledMg=settled,massResidualMg=D(0),settledFraction=None if q['massMg']==0 else fraction,persistent=optical(D(0)if q['massMg']==0 else D(1)),settling=optical(occupied))
def close(actual,want,key):
 if want is None:assert actual is None,(key,actual);return
 a=D(str(actual));assert a.is_finite();floor={'particleVolumeM3':D('1e-35'),'initialMassKg':D('1e-25'),'particleVolumeFraction':D('1e-23'),'radiusM':D('1e-25'),'diameterM':D('1e-25'),'velocityMps':D('1e-23')}.get(key,D('2e-11')if key in ['suspendedHeightMm','occupiedLengthMm','beamOccupied']else D('2e-12'));assert abs(a-want)<=max(abs(want)*D('4e-12'),floor),(key,str(a),str(want))
def verify(rows):
 total=0
 def compare(actual,want,key=''):
  nonlocal total
  if isinstance(want,dict):
   for k,v in want.items():compare(actual[k],v,k)
  else:close(actual,want,key);total+=1
 for row in rows:
  q=row['inputs'];s=row['state'];assert s['inputs']==q;compare(s,reference(q));assert s['reynolds']<.02and s['particleVolumeFraction']<=.0002000000000001and s['opticalDepth']<=.200000000000001
 return total
if __name__=='__main__':
 rows=json.load(open(sys.argv[1]));print(f'Passed {len(rows)} cases / {verify(rows)} independent Stokes, overlap, mass and optical quantities')
