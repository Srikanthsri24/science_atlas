"""Independent whole-report tables, history, units, operands and thermal arithmetic."""
import ast,json,sys
from pathlib import Path
from decimal import Decimal as D
from validate_ionic_phase_report import Report as BaseReport
from validate_copper_plating_report import operands
from validate_combustion_triangle import reference,near,C,H,TH,RATE,HEAT,ETA,AMBIENT
class Report(BaseReport):
 def handle_starttag(self,tag,attrs):super().handle_starttag(tag,[(k,'ionic-phase-record-inputs'if k=='id'and v=='combustion-triangle-record-inputs'else v)for k,v in attrs])
HEADERS=[['Trial','Initial methane (mmol)','Initial oxygen (mmol)','Initial node rise (K)','Guide seconds or manual','Snapshot status','Chronological controls: seconds, fuel access, oxygen access, igniter W, extra cooling W/K','Student observation'],['Trial','Physical time (s)','CH4 remaining (mol)','O2 remaining (mol)','Reacted CH4 (mol)','CO2 reference product (mol)','H2O gas reference product (mol)','Initial C (mol atoms)','Final C (mol atoms)','Initial H (mol atoms)','Final H (mol atoms)','Initial O (mol atoms)','Final O (mol atoms)','Reaction enabled now?'],['Trial','Initial node (J)','Igniter input (J)','Reaction reference release (J)','Retained reaction heat (J)','Unretained reference export (J)','Environmental heat loss (J)','Final node (J)','Reference node (K)','Node threshold (J)','Initial plus supplied (J)','Stored plus exported/lost (J)','Numerical account residual (J)'],['Trial','Interval','Control segment','Start (s)','End (s)','Duration (s)','Reaction active?','Reaction extent (mol)','Initial node (J)','Final node (J)','Igniter (J)','Reaction release (J)','Retained (J)','Unretained export (J)','Environmental loss (J)','CH4 left (mol)','O2 left (mol)','Interval endpoint']]
def arithmetic(source):
 def ev(n):
  if isinstance(n,ast.Constant):return D(ast.get_source_segment(source,n))
  if isinstance(n,ast.UnaryOp)and isinstance(n.op,ast.USub):return-ev(n.operand)
  if isinstance(n,ast.BinOp):
   a,b=ev(n.left),ev(n.right)
   if isinstance(n.op,ast.Add):return a+b
   if isinstance(n.op,ast.Sub):return a-b
   if isinstance(n.op,ast.Mult):return a*b
   if isinstance(n.op,ast.Div):return a/b
  if isinstance(n,ast.Call)and isinstance(n.func,ast.Name)and len(n.args)==1:
   a=ev(n.args[0])
   if n.func.id=='exp':return a.exp()
   if n.func.id=='expm1':return a.exp()-1
  raise AssertionError('Unsupported arithmetic')
 return ev(ast.parse(source,mode='eval').body)
def expected_blocks(q,s):
 out={};put=lambda key,formula,expression,value,unit:out.update({key:(formula,expression,value,unit)})
 total=lambda xs:' + '.join(map(str,xs))or'0';ints=s['intervals'];x=s['burnedMol']
 put('fuelInitial','nF0 = fuelMmol / 1000',f"{q['fuelMmol']} / 1000",s['initialFuelMol'],'mol');put('oxygenInitial','nO0 = oxygenMmol / 1000',f"{q['oxygenMmol']} / 1000",s['initialOxygenMol'],'mol')
 put('initialNode','E0 = C × initialRise',f"{C} * {q['initialRiseK']}",s['initialBodyJ'],'J');put('threshold','Eth = C × thresholdRise',f'{C} * 200',TH,'J')
 put('enthalpy','dH = (HfCO2 + 2×HfH2Ogas - HfCH4) × 1000','(-393.51 + 2 * -241.826 - (-74.87)) * 1000',-HEAT,'J/mol')
 put('elapsed','t = sum(control durations)',total(r['seconds']for r in q['history']),s['elapsedS'],'s');put('extent','x = sum(interval extents)',total(r['reactionMol']for r in ints),x,'mol')
 put('fuelRemaining','nFleft = nF0 - x',f"{s['initialFuelMol']} - {x}",s['fuelRemainingMol'],'mol');put('oxygenRemaining','nOleft = nO0 - 2×x',f"{s['initialOxygenMol']} - 2 * {x}",s['oxygenRemainingMol'],'mol')
 put('co2','nCO2 = x',str(x),x,'mol');put('water','nH2Ogas = 2×x',f'2 * {x}',2*x,'mol')
 put('carbonInitial','C0 = nF0',str(s['initialFuelMol']),s['carbonInitialMol'],'mol atoms');put('carbonFinal','Cfinal = nFleft + nCO2',f"{s['fuelRemainingMol']} + {x}",s['carbonFinalMol'],'mol atoms')
 put('hydrogenInitial','H0 = 4×nF0',f"4 * {s['initialFuelMol']}",s['hydrogenInitialMol'],'mol atoms');put('hydrogenFinal','Hfinal = 4×nFleft + 2×nH2Ogas',f"4 * {s['fuelRemainingMol']} + 2 * {2*x}",s['hydrogenFinalMol'],'mol atoms')
 put('oxygenAtomInitial','O0 = 2×nO0',f"2 * {s['initialOxygenMol']}",s['oxygenInitialMol'],'mol atoms');put('oxygenAtomFinal','Ofinal = 2×nOleft + 2×nCO2 + nH2Ogas',f"2 * {s['oxygenRemainingMol']} + 2 * {x} + {2*x}",s['oxygenFinalMol'],'mol atoms')
 put('ignition','Qign = sum(interval igniter inputs)',total(r['ignitionJ']for r in ints),s['ignitionJ'],'J');put('reactionHeat','Qchem = x × release',f'{x} * {HEAT}',s['chemicalJ'],'J');put('retained','Qretain = eta × Qchem',f"{ETA} * {s['chemicalJ']}",s['retainedJ'],'J');put('exported','Qexport = (1-eta) × Qchem',f"(1 - {ETA}) * {s['chemicalJ']}",s['exportedJ'],'J')
 put('loss','Qloss = sum(interval losses)',total(r['lossJ']for r in ints),s['lossJ'],'J');put('nodeTemperature','Tnode = Ta + Efinal / C',f"{AMBIENT} + {s['bodyJ']} / {C}",s['bodyK'],'K')
 put('inputAccount','Ein = E0 + Qign + Qchem',f"{s['initialBodyJ']} + {s['ignitionJ']} + {s['chemicalJ']}",s['energyInputJ'],'J');put('outputAccount','Eaccount = Efinal + Qloss + Qexport',f"{s['bodyJ']} + {s['lossJ']} + {s['exportedJ']}",s['energyAccountedJ'],'J');put('residual','epsilon = E0 + Qign + Qchem - Efinal - Qloss - Qexport',f"{s['initialBodyJ']} + {s['ignitionJ']} + {s['chemicalJ']} - {s['bodyJ']} - {s['lossJ']} - {s['exportedJ']}",D(0),'J')
 for i,r in enumerate(ints):
  control=q['history'][r['segment']];extra=D(str(control['coolingWk']));spark=D(str(control['ignitionW']));decay=(H+extra)/C;power=spark+(ETA*HEAT*RATE if r['burning']else 0);eq=power/decay;z=decay*r['durationS'];a=1-(-z).exp();b=z-a;prefix=f'interval{i}:'
  put(prefix+'decay','lambda = (Hpassive + Hextra) / C',f'({H} + {extra}) / {C}',decay,'1/s');put(prefix+'power','P = Pign + burningFlag × eta × release × rate',f"{spark} + {int(r['burning'])} * {ETA} * {HEAT} * {RATE}",power,'W');put(prefix+'decayTime','z = lambda × dt',f"{decay} * {r['durationS']}",z,'1');put(prefix+'relaxation','a = -expm1(-z)',f'-expm1(-({z}))',a,'1');put(prefix+'equilibrium','Eeq = P / lambda',f'{power} / {decay}',eq,'J')
  put(prefix+'node','Eend = Estart × exp(-z) + Eeq × a',f"{r['initialBodyJ']} * exp(-({z})) + {eq} * {a}",r['finalBodyJ'],'J')
  expression=f'{z} * {z} * (0.5 + {z} * (-1 / 6 + {z} * (1 / 24 + {z} * (-1 / 120 + {z} / 720))))'if z<D('.0001')else f'{z} + expm1(-({z}))'
  put(prefix+'lossKernel','b = z - (1-exp(-z))',expression,b,'1');put(prefix+'loss','Qloss = Estart × a + Eeq × b',f"{r['initialBodyJ']} * {a} + {eq} * {b}",r['lossJ'],'J')
 return out
def validate(html):
 p=Report();p.feed(html);r=json.loads(p.payload);trials=r['trials'];assert len(p.tables)==4 and len(trials)<=40
 for table,headers in zip(p.tables,HEADERS):assert table[0]==headers and all(len(row)==len(headers)for row in table)
 assert all(len(p.tables[i])==len(trials)+1 for i in range(3));interval_rows=[];count=0
 for i,q in enumerate(trials):
  t=q['guideSeconds'];label='Manual reference-burner snapshot'
  if t is None:assert q['guideBase']is None
  else:
   base=q['guideBase'];assert 0<=t<=180 and base is not None
   for key in ['fuelMmol','oxygenMmol','initialRiseK']:assert q[key]==base[key]
   schedule=[(20,40,True,True,1,0),(40,70,True,True,0,0),(70,90,False,True,0,0),(90,110,True,True,1,0),(110,130,True,False,0,0),(130,150,True,True,1,0),(150,170,True,True,0,.02)]
   expected=[dict(seconds=min(t,end)-start,fuelGate=f,oxygenGate=o,ignitionW=power,coolingWk=cool)for start,end,f,o,power,cool in schedule if t>start];assert q['history']==expected;label='Guided snapshot before verification'if t<170 else'Verified guided reference'
  s=reference(q);prep=p.tables[0][i+1];near(prep[0],D(i+1));assert prep[5]==label and prep[7]==q['note']
  for col,key in [(1,'fuelMmol'),(2,'oxygenMmol'),(3,'initialRiseK')]:near(prep[col],D(str(q[key])))
  if t is None:assert prep[4]=='Manual'
  else:near(prep[4],D(str(t)))
  controls=prep[6].split(' | ')if prep[6]else[];assert len(controls)==len(q['history'])
  for text,control in zip(controls,q['history']):
   seconds,f,o,ign,cool=text.split(',');near(seconds,D(str(control['seconds'])));assert(f,o)==('open'if control['fuelGate']else'closed','open'if control['oxygenGate']else'closed');near(ign,D(str(control['ignitionW'])));near(cool,D(str(control['coolingWk'])))
  for table,keys in [(1,['elapsedS','fuelRemainingMol','oxygenRemainingMol','burnedMol','carbonDioxideMol','waterVapourMol','carbonInitialMol','carbonFinalMol','hydrogenInitialMol','hydrogenFinalMol','oxygenInitialMol','oxygenFinalMol']),(2,['initialBodyJ','ignitionJ','chemicalJ','retainedJ','exportedJ','lossJ','bodyJ','bodyK','thresholdJ','energyInputJ','energyAccountedJ','energyResidualJ'])]:
   row=p.tables[table][i+1];near(row[0],D(i+1))
   for col,key in enumerate(keys,1):
    if key=='energyResidualJ':assert abs(D(row[col]))<=max(D('1e-30'),abs(s['energyInputJ'])*D('8e-15'))
    else:near(row[col],s[key])
  assert p.tables[1][i+1][-1]==('Yes'if s['burning']else'No')
  for j,v in enumerate(s['intervals']):interval_rows.append([i+1,j+1,v['segment']+1,v['startS'],v['endS'],v['durationS'],'Yes'if v['burning']else'No',*[v[k]for k in ['reactionMol','initialBodyJ','finalBodyJ','ignitionJ','chemicalJ','retainedJ','exportedJ','lossJ','fuelRemainingMol','oxygenRemainingMol']],v['event']])
  expected=expected_blocks(q,s);blocks=[b for b in p.blocks if b['trial']==i];assert len(blocks)==len(expected)and set(b['key']for b in blocks)==set(expected)
  for b in blocks:
   formula,expression,value,unit=expected[b['key']];assert b['formula']==formula;number,actual_unit=b['result'].split(' ',1);assert actual_unit==unit
   if b['key']=='residual':
    allowance=max(D('1e-30'),abs(s['energyInputJ'])*D('8e-15'));assert abs(D(number))<=allowance and abs(arithmetic(b['substitution']))<=allowance;operands(b['substitution'],expression)
   else:near(number,value);near(arithmetic(b['substitution']),value);operands(b['substitution'],expression)
   count+=1
 assert len(p.tables[3])==len(interval_rows)+1
 for row,expected in zip(p.tables[3][1:],interval_rows):
  for actual,value in zip(row,expected):
   if isinstance(value,str):assert actual==value
   else:near(actual,D(value))
 return {'observations':len(trials),'workedBlocks':count,'intervalRows':len(interval_rows)}
if __name__=='__main__':print('PASS',json.dumps(validate(Path(sys.argv[1]if len(sys.argv)>1 else'reports/chemistry-expansion/CL-0127/report-fixture.html').read_text())))
