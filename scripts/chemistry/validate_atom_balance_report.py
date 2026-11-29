"""Independent integer report, exact operands, units and provenance audit."""
import ast,json,math,sys
from pathlib import Path
from validate_ionic_phase_report import Report as BaseReport
class Report(BaseReport):
 def handle_starttag(self,tag,attrs):super().handle_starttag(tag,[(k,'ionic-phase-record-inputs'if k=='id'and v=='atom-balance-record-inputs'else v)for k,v in attrs])
HEADERS=[['Trial','H2 coefficient','O2 coefficient','H2O coefficient','Mapping fraction','Guide seconds or manual','Snapshot status','Student observation'],['Trial','Element','Reactant atom count','Product atom count','Products minus reactants','Element balanced?'],['Trial','Reactant atoms','Product atoms','Matched H atoms','Matched O atoms','Unmatched reactant atoms','Unmatched product atoms','Nonempty balanced equation?','Common divisor','Primitive H2 coefficient','Primitive O2 coefficient','Primitive H2O coefficient'],['Trial','Element','Reactant atom ID','Product atom ID']]
def arithmetic(source):
 def ev(n):
  if isinstance(n,ast.Constant):return n.value
  if isinstance(n,ast.UnaryOp)and isinstance(n.op,ast.USub):return-ev(n.operand)
  if isinstance(n,ast.BinOp):
   a,b=ev(n.left),ev(n.right)
   if isinstance(n.op,ast.Mult):return a*b
   if isinstance(n.op,ast.Add):return a+b
   if isinstance(n.op,ast.Sub):return a-b
   if isinstance(n.op,ast.Div):return a/b
  if isinstance(n,ast.Call)and isinstance(n.func,ast.Name)and n.func.id in ['min','gcd']:return(min if n.func.id=='min'else math.gcd)(*[ev(a)for a in n.args])
  raise AssertionError('Unsupported calculation')
 return ev(ast.parse(source,mode='eval').body)
def validate(html):
 p=Report();p.feed(html);r=json.loads(p.payload);trials=r['trials'];assert len(p.tables)==4 and 0<=len(trials)<=40
 for table,h in zip(p.tables,HEADERS):assert table[0]==h and all(len(row)==len(h)for row in table)
 expected=[[]for _ in range(4)]
 for i,q in enumerate(trials):
  a,b,c=[q[k]for k in ['hydrogen','oxygen','water']];assert all(type(v)is int and 0<=v<=6 for v in [a,b,c]);assert 0<=q['mapping']<=1
  hl,ol,hr,orr=2*a,2*b,2*c,c;nl,nr=hl+ol,hr+orr;mh,mo=min(hl,hr),min(ol,orr);balanced=bool(nl or nr)and hl==hr and ol==orr;d=math.gcd(a,b,c)if balanced else None
  status='Empty equality is not a chemical equation'if not(nl or nr)else('Balanced smallest whole-number ratio'if d==1 else'Balanced multiple; reduce the coefficients')if balanced else'Unbalanced atom inventory'
  t=q['guideSeconds']
  if t is None:label='Manual · '+status
  else:
   assert 0<=t<=180 and(a,b,c)==(1 if t<30 else 2,1,1 if t<50 else 2);assert abs(q['mapping']-min(1,max(0,(t-60)/75)))<1e-14;label=('Guided snapshot before verification · 'if t<165 else'Verified guided inventory · ')+status
  expected[0].append([i+1,a,b,c,q['mapping'],t if t is not None else'Manual',label,q['note']])
  expected[1].extend([[i+1,'H',hl,hr,hr-hl,'Yes'if hl==hr else'No'],[i+1,'O',ol,orr,orr-ol,'Yes'if ol==orr else'No']])
  expected[2].append([i+1,nl,nr,mh,mo,nl-mh-mo,nr-mh-mo,'Yes'if balanced else'No',d if balanced else'Unavailable',a//d if balanced else'Unavailable',b//d if balanced else'Unavailable',c//d if balanced else'Unavailable'])
  leftH=[f'h2-{j}-{k}'for j in range(a)for k in [0,1]];leftO=[f'o2-{j}-{k}'for j in range(b)for k in [0,1]];rightH=[f'water-{j}-{k}'for j in range(c)for k in [1,2]];rightO=[f'water-{j}-0'for j in range(c)]
  for element,left,right in [('H',leftH,rightH),('O',leftO,rightO)]:expected[3].extend([[i+1,element,x,y]for x,y in zip(left,right)])
  blocks={}
  def put(k,f,e,v,u='atoms'):blocks[k]=(f,e,v,u)
  put('leftH','HL = 2 × a',f'2 * {a}',hl);put('rightH','HR = 2 × c',f'2 * {c}',hr);put('differenceH','dH = HR - HL',f'{hr} - {hl}',hr-hl)
  put('leftO','OL = 2 × b',f'2 * {b}',ol);put('rightO','OR = 1 × c',f'1 * {c}',orr);put('differenceO','dO = OR - OL',f'{orr} - {ol}',orr-ol)
  put('totalL','NL = HL + OL',f'{hl} + {ol}',nl);put('totalR','NR = HR + OR',f'{hr} + {orr}',nr)
  put('matchedH','MH = min(HL, HR)',f'min({hl}, {hr})',mh);put('matchedO','MO = min(OL, OR)',f'min({ol}, {orr})',mo)
  put('unmatchedL','UL = NL - MH - MO',f'{nl} - {mh} - {mo}',nl-mh-mo);put('unmatchedR','UR = NR - MH - MO',f'{nr} - {mh} - {mo}',nr-mh-mo)
  put('divisor','g = gcd(a, b, c)',f'gcd({a}, {b}, {c})'if balanced else'Not evaluated',d,'1')
  for key,v in [('hydrogen',a),('oxygen',b),('water',c)]:put('primitive:'+key,'reduced coefficient = coefficient / g',f'{v} / {d}'if balanced else'Not evaluated',v//d if balanced else None,'1')
  actual=[v for v in p.blocks if v['trial']==i];assert len(actual)==16 and set(v['key']for v in actual)==set(blocks)
  for block in actual:
   formula,expression,value,unit=blocks[block['key']];assert block['formula']==formula
   if value is None:assert block['substitution']=='Not evaluated'and block['result']=='Unavailable'
   else:
    assert ast.dump(ast.parse(block['substitution'],mode='eval'))==ast.dump(ast.parse(expression,mode='eval'));assert arithmetic(block['substitution'])==value;assert block['result']==f'{value} {unit}'
 for table,rows in zip(p.tables,expected):
  assert len(table)==len(rows)+1
  for actual,wanted in zip(table[1:],rows):
   for a,b in zip(actual,wanted):
    if isinstance(b,(int,float)):assert float(a)==b
    else:assert a==b
 return {'observations':len(trials),'workedBlocks':len(p.blocks),'mappingRows':len(expected[3])}
if __name__=='__main__':print('PASS',json.dumps(validate(Path(sys.argv[1]if len(sys.argv)>1 else'reports/chemistry-expansion/CL-0126/report-fixture.html').read_text())))
