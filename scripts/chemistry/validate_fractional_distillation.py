"""Independent Decimal bottom-up operating-line shooting and bracketing.

The implementation uses a simultaneous Newton/tridiagonal solve. This audit
instead guesses bottoms composition, walks upward using envelope balances,
and brackets the total-condenser boundary; no implementation solver is reused.
"""
from decimal import Decimal as D,getcontext
import json,sys
getcontext().prec=85

def reference(raw):
 q={k:D(str(v))for k,v in raw.items()};N=int(q['trays']);feed=N//2;F=q['feedMolPerMin'];z=q['feedA'];a=q['alpha'];d=q['distillateFraction'];b=1-d;l=q['refluxRatio']*d;v=l+d;ls=l+1
 def eq(x):return a*x/(1+(a-1)*x)
 def shoot(xb):
  xd=(z-b*xb)/d;xx=[D(0)]*(N+1);xx[N]=xb
  for i in range(N-1,-1,-1):
   xx[i]=(v*eq(xx[i+1])+b*xb)/ls if i>=feed else (v*eq(xx[i+1])-d*xd)/l
   if xx[i]<0:return D(-1),xx,xd
   if xx[i]>1:return D(1),xx,xd
  return eq(xx[0])-xd,xx,xd
 if a==1:xx=[z]*(N+1);xd=z;xb=z
 else:
  lo=max(D(0),(z-d)/b);hi=z;assert shoot(lo)[0]<=0 and shoot(hi)[0]>=0
  for _ in range(280):
   mid=(lo+hi)/2;err,_,_=shoot(mid)
   if err>0:hi=mid
   else:lo=mid
  xb=(lo+hi)/2;err,xx,xd=shoot(xb);assert abs(err)<D('1e-65')
 DD=F*d;B=F*b;L=F*l;V=F*v;Ls=F*ls;minutes=q['seconds']/60
 stages=[]
 for i,x in enumerate(xx):
  reb=i==N;isfeed=i==feed;il=Ls if reb or i>feed else L;ol=B if reb else L if i<feed else Ls;iv=D(0)if reb else V;ov=V;ila=xx[N-1]if reb else xd if i==0 else xx[i-1];iva=None if reb else eq(xx[i+1]);ff=F if isfeed else D(0);y=eq(x);lin=il*ila+iv*(iva or D(0))+ff*z;lout=ol*x+ov*y
  stages.append(dict(stage=i+1,kind='Partial reboiler'if reb else'Equilibrium tray',feed=isfeed,liquidA=x,vapourA=y,inLiquid=il,outLiquid=ol,inVapour=iv,outVapour=ov,inLiquidA=ila,inVapourA=iva,feedFlow=ff,lightIn=lin,lightOut=lout,lightResidual=D(0),totalResidual=D(0)))
 fm=F*minutes;dm=DD*minutes;bm=B*minutes;fa=fm*z;da=dm*xd;ba=bm*xb;duty=V*40000/60
 return dict(feedStage=feed+1,equilibriumStages=N+1,F=F,D=DD,B=B,L=L,V=V,Ls=Ls,xD=xd,xB=xb,stages=stages,minutes=minutes,feedMoles=fm,distillateMoles=dm,bottomsMoles=bm,feedAMoles=fa,distillateAMoles=da,bottomsAMoles=ba,collectedDistillateA=xd if dm else None,collectedBottomsA=xb if bm else None,streamRecoveryPercent=100*DD*xd/(F*z),collectedRecoveryPercent=100*da/fa if fa else None,totalRateResidual=D(0),lightRateResidual=D(0),totalMolesResidual=D(0),lightMolesResidual=D(0),latentJPerMol=40000,dutyW=duty,reboilerEnergyJ=duty*q['seconds'],condenserEnergyJ=duty*q['seconds'])

def close(actual,want,key=''):
 if want is None or isinstance(want,(str,bool)):assert actual==want,(key,actual,want);return
 actual=D(str(actual));want=D(str(want));assert actual.is_finite();floor=D('2e-10')if'residual'in key.lower()else D('2e-12');assert abs(actual-want)<=max(floor,abs(want)*D('3e-10')),(key,actual,want)
def verify(rows):
 count=0
 def compare(actual,want,key=''):
  nonlocal count
  if isinstance(want,dict):
   for k,v in want.items():compare(actual[k],v,k)
  elif isinstance(want,list):
   assert len(actual)==len(want)
   for a,b in zip(actual,want):compare(a,b,key)
  else:close(actual,want,key);count+=1
 for row in rows:compare(row['state'],reference(row['inputs']))
 return count
if __name__=='__main__':
 rows=json.load(open(sys.argv[1]));print(f'Passed {len(rows)} column cases / {verify(rows)} independently solved stage, flow, energy and collection quantities')
