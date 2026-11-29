"""Independent 80-digit composition, spherical-cap and hydrostatic reference."""
from decimal import Decimal as D,getcontext
import json,sys
getcontext().prec=80
PI=D('3.1415926535897932384626433832795028841971693993751058209749445923078164062862089986280348')
def cube_root(x):
 y=x if x>1 else D(1)
 for _ in range(200):
  next_y=(2*y+x/y**2)/3
  if abs(next_y-y)<D('1e-75')*max(D(1),abs(y)):return next_y
  y=next_y
 raise AssertionError('Cube root failed')
def reference(raw):
 q={k:D(v) for k,v in raw.items()};m=q['totalMassG'];w=q['zincMassFraction'];beta=q['volumeCorrection'];water=q['waterMl'];lower=q['lowering'];cu=m*(1-w);zn=m*w;ncu=cu/D('63.546');nzn=zn/D('65.38');vcu=cu/D('8.96');vzn=zn/D('7.134');v0=vcu+vzn;shape=4*w*(1-w);factor=1+beta*shape;excess=v0*beta*shape;v=v0*factor;r=cube_root(3*v/(4*PI));area=9*PI;fraction=min(D(1),lower);h=2*r*fraction
 # Spherical-cap volume via pi*h²*(r−h/3), independently of normalized polynomial.
 submerged=PI*h*h*(r-h/3);f=submerged/v;initial=water/area;level=(water+submerged)/area;centre=level+r*(1-2*lower);weight=m/D(1000)*D('9.81');fluidmass=submerged/D(1000);buoyancy=fluidmass*D('9.81');tension=weight-buoyancy;full=lower>=1;candidate=m/submerged if submerged else None
 return dict(copperMassG=cu,zincMassG=zn,copperMol=ncu,zincMol=nzn,totalMol=ncu+nzn,zincAtomFraction=nzn/(ncu+nzn),copperReferenceVolumeMl=vcu,zincReferenceVolumeMl=vzn,additiveVolumeMl=v0,compositionShape=shape,volumeMultiplier=factor,excessVolumeMl=excess,volumeMl=v,additiveDensityGml=m/v0,densityGml=m/v,arithmeticDensityGml=(1-w)*D('8.96')+w*D('7.134'),arithmeticErrorGml=(1-w)*D('8.96')+w*D('7.134')-m/v0,zincAdditiveVolumeFraction=vzn/v0,radiusCm=r,areaCm2=area,capFraction=fraction,submergedFraction=f,submergedMl=submerged,initialLevelCm=initial,levelCm=level,centreYcm=centre,massKg=m/1000,weightN=weight,displacedFluidMassKg=fluidmass,buoyancyN=buoyancy,tensionN=tension,reconstructedSubmergedMl=submerged,fullySubmerged=full,partialCandidateDensityGml=candidate,hydrostaticDensityGml=candidate if full else None)
def verify(rows):
 count=0
 for row in rows:
  ref=reference(row['inputs'])
  for key,value in ref.items():
   actual=row[key]
   if value is None:assert actual is None,(key,actual)
   elif isinstance(value,bool):assert actual is value,(key,actual,value)
   else:
    v=D(str(actual));assert v.is_finite();tol=max(abs(value)*D('3e-11'),D('1e-65'));assert abs(v-value)<=tol,(key,actual,str(value))
   count+=1
  for key,tol in [('massResidualG','1e-12'),('waterResidualMl','1e-12'),('forceResidualN','1e-14')]:assert abs(D(str(row[key])))<=D(tol);count+=1
 return count
if __name__=='__main__':
 rows=json.load(open(sys.argv[1]));n=verify(rows);print(f'Passed {len(rows)} independent alloy/hydrostatic cases / {n} high-precision quantities and closure checks')
