"""Independent 80-digit density reference using the full 4x4 covariance matrix."""
from decimal import Decimal as D,getcontext,ROUND_HALF_UP
import json,sys
getcontext().prec=80
def reference(raw):
 q={k:D(str(v))for k,v in raw.items()};rnd=lambda v,step:(v/step).quantize(D(1),rounding=ROUND_HALF_UP)*step
 indications=[rnd(q[k],q['lengthStepMm'])for k in ['lengthMm','widthMm','heightMm']];dims=[x-q['zeroMm']for x in indications];loaded=rnd(q['loadedG'],q['massStepG']);empty=rnd(q['emptyG'],q['massStepG']);m=loaded-empty;v=dims[0]*dims[1]*dims[2]/1000;rho=m/v
 quant=q['lengthStepMm']**2/12;zero=q['zeroStandardMm']**2;mq=q['massStepG']**2/6;mv=mq+q['massCalibrationG']**2
 # x=(mass,L,W,H), cov(length_i,length_j)=shared zero variance.
 jac=[1/v]+[-rho/x for x in dims];cov=[[D(0)for j in range(4)]for i in range(4)];cov[0][0]=mv
 for i in range(1,4):
  for j in range(1,4):cov[i][j]=zero+(quant if i==j else 0)
 variance=sum(jac[i]*cov[i][j]*jac[j]for i in range(4)for j in range(4));cs=rho*sum(1/x for x in dims);contributions=[jac[0]**2*mq,jac[0]**2*q['massCalibrationG']**2]+[c*c*quant for c in jac[1:]]+[cs*cs*zero]
 vv=sum((v/dims[i])*(v/dims[j])*cov[i+1][j+1]for i in range(3)for j in range(3))
 return dict(indications=indications,loadedIndicationG=loaded,emptyIndicationG=empty,dimensions=dims,massG=m,volumeMm3=v*1000,volumeCm3=v,densityGcm3=rho,densityKgm3=rho*1000,lengthVariance=quant,zeroVariance=zero,massQuantVariance=mq,massVariance=mv,massStandardG=mv.sqrt(),dimensionSensitivities=jac[1:],zeroSensitivity=cs,massSensitivity=jac[0],variance=variance,standardDensity=variance.sqrt(),expandedDensity=2*variance.sqrt(),relativeStandard=variance.sqrt()/rho,volumeStandardCm3=vv.sqrt(),lengthCovarianceMm2=zero,coverageFactor=D(2),contributionVariances=contributions,contributionFractions=[x/variance for x in contributions])
def close(a,b,key):
 a=D(str(a));assert a.is_finite();assert abs(a-b)<=max(D('1e-14'),abs(b)*D('3e-12')),(key,str(a),str(b))
def verify(rows):
 count=0
 for row in rows:
  s=row['state'];r=reference(row['inputs']);assert s['inputs']==row['inputs']
  for k,v in r.items():
   a=[c['variance']for c in s['contributions']]if k=='contributionVariances'else [c['fraction']for c in s['contributions']]if k=='contributionFractions'else s[k]
   if isinstance(v,list):
    assert len(a)==len(v)
    for av,bv in zip(a,v):close(av,bv,k);count+=1
   else:close(a,v,k);count+=1
 return count
if __name__=='__main__':
 rows=json.load(open(sys.argv[1]));print(f'Passed {len(rows)} cases / {verify(rows)} independent covariance, density and unit quantities')
