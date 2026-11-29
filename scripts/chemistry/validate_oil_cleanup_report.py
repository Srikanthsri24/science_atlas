"""Independent HTML tables, arithmetic substitutions, guide provenance and analytical cylinder levels."""
import ast,json,sys,math
from validate_oil_cleanup import reference,D,near,scale_for
from validate_fuel_calorimetry_report import Report as BaseReport
class Report(BaseReport):
 def handle_starttag(self,tag,attrs):
  if tag=='script':
   a=dict(attrs);assert a.get('id')=='oil-cleanup-record-inputs';attrs=[(k,'fuel-calorimetry-record-inputs' if k=='id' else v) for k,v in attrs]
  super().handle_starttag(tag,attrs)
def expression(text):
 def walk(n):
  if isinstance(n,ast.Constant) and type(n.value) in (int,float):return D(ast.get_source_segment(text,n))
  if isinstance(n,ast.UnaryOp) and isinstance(n.op,ast.USub):return -walk(n.operand)
  if isinstance(n,ast.BinOp):
   a,b=walk(n.left),walk(n.right)
   if isinstance(n.op,ast.Add):return a+b
   if isinstance(n.op,ast.Sub):return a-b
   if isinstance(n.op,ast.Mult):return a*b
   if isinstance(n.op,ast.Div):return a/b
  if isinstance(n,ast.Call) and isinstance(n.func,ast.Name) and not n.keywords:
   a=[walk(v) for v in n.args]
   if n.func.id=='min':return min(a)
   if n.func.id=='max':return max(a)
   if n.func.id=='exp' and len(a)==1:return a[0].exp()
   if n.func.id=='expm1' and len(a)==1:return a[0].exp()-1
  raise AssertionError('Unsupported oil cleanup arithmetic')
 return walk(ast.parse(text,mode='eval').body)
def analytical_volume(t,level):
 r=3;h=10
 if t==0:return math.pi*r*r*max(0,min(h,level))
 slope=math.tan(t);intercept=level/math.cos(t)
 lo=max(-r,min(r,-intercept/slope));hi=max(-r,min(r,(h-intercept)/slope))
 def f0(x):return x*math.sqrt(max(0,r*r-x*x))+r*r*math.asin(x/r)
 def f1(x):return -2/3*max(0,r*r-x*x)**1.5
 return intercept*(f0(hi)-f0(lo))+slope*(f1(hi)-f1(lo))+h*(f0(r)-f0(hi))
def spill_angle(v):
 if v==0:return math.pi/2
 lo=0;hi=math.pi/2
 for _ in range(60):
  t=(lo+hi)/2
  if analytical_volume(t,10*math.cos(t)-3*math.sin(t))>v:lo=t
  else:hi=t
 return (lo+hi)/2
def verify(text):
 doc=Report(text);assert doc.scripts==1 and len(doc.tables)==4
 r=json.loads(doc.payload);trials=r['trials'];assert 0<len(trials)<=30
 assert len(r['plan'])<=4000 and len(r['conclusion'])<=4000
 assert all(len(t)==len(trials)+1 for t in doc.tables);assert len(doc.articles)==36*len(trials)
 works=list(zip(['initialOil','capacity','endpoint','approach','survival','retainedOil','freeOil','freeOilVolume','recoveredDry','immersedDry','recoveredOil','immersedOil','film','freeWater','available','actualPour','unfilled','receiverOil','receiverWater','donorOil','donorWater','receiverOilMass','donorOilMass','wetMass','apparentGain','correctedGain','oilFraction','totalRecovered','surfacePercent','totalPercent','oilBalance','oilResidual','waterBalance','waterResidual','dryBalance','dryResidual'],['initialOilG','capacityOilG','endpointOilG','approach','survival','retainedOilG','freeOilG','freeOilMl','recoveredDryG','immersedDryG','recoveredOilG','immersedOilG','recoveredWaterMl','freeWaterMl','availableMl','actualPourMl','unfilledRequestMl','receiverOilMl','receiverWaterMl','donorOilMl','donorWaterMl','receiverOilG','donorFreeOilG','balanceWetG','apparentOilGainG','correctedOilGainG','oilReceiverPercent','totalRecoveredOilG','surfaceRecoveredPercent','totalRecoveredPercent','oilAfterG','oilResidualG','waterAfterMl','waterResidualMl','dryAfterG','dryResidualG'],['g','g','g','1','1','g','g','mL','g','g','g','g','mL','mL','mL','mL','mL','mL','mL','mL','mL','g','g','g','g','g','%','g','%','%','g','g','mL','mL','g','g']))
 groups=[['initialOilG','capacityOilG','endpointOilG','retainedOilG','freeOilG','recoveredDryG','immersedDryG','recoveredOilG','immersedOilG','recoveredWaterMl','balanceWetG','apparentOilGainG','correctedOilGainG'],['availableMl','actualPourMl','unfilledRequestMl','donorOilMl','donorWaterMl','receiverOilMl','receiverWaterMl','oilReceiverPercent','surfaceRecoveredPercent','totalRecoveredPercent'],['oilAfterG','oilResidualG','waterAfterMl','waterResidualMl','dryAfterG','dryResidualG']]
 for i,q in enumerate(trials):
  s=reference(q);assert len(q['note'])<=4000;pose=D(q['preTilt']);assert 0<=pose<=1 and (not pose or q['pickup']==1)
  t=q['guideSeconds']
  if t is not None:
   assert type(t) in (int,float) and 0<=t<=180;tt=D(t)
   snapshot=reference(dict(waterMl=100,oilMl=10,sorbentG=1,capacityGG=6,rateMin=.12,minutes=20,filmMlG=1,pickup=1,pourMl=0))
   expected=dict(waterMl=100,oilMl=10,sorbentG=1,capacityGG=6,rateMin=D('.12'),filmMlG=1,minutes=tt/3 if t<60 else D(20),pickup=0 if t<60 else (tt-60)/30 if t<90 else D(1),pourMl=0 if t<125 else snapshot['freeOilMl']*(tt-125)/30 if t<155 else snapshot['freeOilMl']+10*(tt-155)/25)
   for key,value in expected.items():near(q[key],D(value))
   near(pose,D(0) if t<105 else (tt-105)/20 if t<125 else D(1))
  prep=doc.tables[0][i+1];assert len(prep)==13 and prep[0]==str(i+1) and prep[-1]==q['note']
  for actual,key in zip(prep[1:11],['waterMl','oilMl','sorbentG','capacityGG','rateMin','minutes','filmMlG','pickup','pourMl','preTilt']):near(actual,D(q[key]))
  assert prep[11]==('Manual' if t is None else str(t))
  for table,keys in zip(doc.tables[1:],groups):
   row=table[i+1];assert len(row)==len(keys)+1+(table is doc.tables[3]) and row[0]==str(i+1)
   for actual,key in zip(row[1:],keys):
    if s[key] is None:
     why='empty receiver' if key=='oilReceiverPercent' else 'no initial oil' if key in ['surfaceRecoveredPercent','totalRecoveredPercent'] else 'recover material fully';assert actual=='Undefined: '+why
    else:near(actual,s[key],scale_for(key,q,s))
  remaining=float(s['donorOilMl']+s['donorWaterMl']);angle=spill_angle(remaining) if q['pourMl']>0 else float(pose)*spill_angle(float(s['availableMl']))
  assert abs(float(doc.tables[3][i+1][-1])-angle*180/math.pi)<1e-7,(i,doc.tables[3][i+1][-1],angle*180/math.pi,remaining,q)
  for a,(key,statekey,unit) in zip(doc.articles[i*36:(i+1)*36],works):
   assert a['key']==key and a['strong'] and a['p'];sub,result=a['code'].split(' = ');number,u=result.split(' ',1);assert u==unit;value=s[statekey]
   if value is None:assert number=='Undefined' and a['valueAttribute']=='null' and sub.startswith('Undefined:')
   else:
    scale=scale_for(statekey,q,s)
    near(number,value,scale);near(a['valueAttribute'],value,scale)
    if key=='correctedGain':scale=D(q['sorbentG'])+s['recoveredOilG']+s['recoveredWaterMl']
    near(expression(sub),value,scale)
 return len(trials),len(doc.articles)
if __name__=='__main__':
 n,w=verify(open(sys.argv[1]).read());print(f'Passed {n} oil cleanup HTML observations / {w} independent worked substitutions, four tables and analytical tilt angles')
