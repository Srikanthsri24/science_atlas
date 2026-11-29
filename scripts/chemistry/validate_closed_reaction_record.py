"""Evaluate every worked substitution with an independent restricted Decimal AST."""
import ast,json,sys
from decimal import Decimal as D,getcontext
getcontext().prec=80
ALLOWED=(ast.Expression,ast.BinOp,ast.UnaryOp,ast.Constant,ast.Add,ast.Sub,ast.Mult,ast.Div,ast.Pow,ast.USub,ast.UAdd,ast.Call,ast.Name,ast.Load)
def expression(text):
 text=text.replace('×','*').replace('−','-').replace('^','**');tree=ast.parse(text,mode='eval');assert all(isinstance(n,ALLOWED)for n in ast.walk(tree)),text
 def run(n):
  if isinstance(n,ast.Expression):return run(n.body)
  if isinstance(n,ast.Constant):return D(ast.get_source_segment(text,n))
  if isinstance(n,ast.UnaryOp):return -run(n.operand)if isinstance(n.op,ast.USub)else run(n.operand)
  if isinstance(n,ast.Call):assert isinstance(n.func,ast.Name)and n.func.id=='min'and len(n.args)==2 and not n.keywords;return min(run(n.args[0]),run(n.args[1]))
  a,b=run(n.left),run(n.right)
  if isinstance(n.op,ast.Add):return a+b
  if isinstance(n.op,ast.Sub):return a-b
  if isinstance(n.op,ast.Mult):return a*b
  if isinstance(n.op,ast.Div):return a/b
  assert isinstance(n.op,ast.Pow)and b==int(b)and abs(b)<=5;return a**int(b)
 return run(tree)
def verify(rows):
 n=0
 for row in rows:
  assert len(row['workings'])==35
  for w in row['workings']:
   assert w['key']and w['formula']and w['unit']
   if w['result']is None:assert w['substitution'].startswith('Undefined');continue
   want=expression(w['substitution']);actual=D(str(w['result']));assert actual.is_finite();floor=D('3e-13')if w['unit']=='g'else D('2e-18');assert abs(actual-want)<=max(floor,abs(want)*D('5e-11')),(w,want);n+=1
 return n
if __name__=='__main__':
 rows=json.load(open(sys.argv[1]));print(f'Passed {len(rows)} practical calculation sets / {verify(rows)} independently evaluated substitutions')
