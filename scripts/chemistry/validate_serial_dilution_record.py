"""Evaluate every numeric substitution independently using Decimal and a restricted AST."""
import ast,json,sys
from decimal import Decimal as D,getcontext
getcontext().prec=80
ALLOWED=(ast.Expression,ast.BinOp,ast.UnaryOp,ast.Constant,ast.Add,ast.Sub,ast.Mult,ast.Div,ast.Pow,ast.USub,ast.UAdd,ast.Load)
def expression(text):
 text=text.replace('×','*').replace('−','-').replace('^','**');tree=ast.parse(text,mode='eval')
 assert all(isinstance(n,ALLOWED)for n in ast.walk(tree)),text
 def run(n):
  if isinstance(n,ast.Expression):return run(n.body)
  if isinstance(n,ast.Constant):return D(ast.get_source_segment(text,n))
  if isinstance(n,ast.UnaryOp):return -run(n.operand)if isinstance(n.op,ast.USub)else run(n.operand)
  a,b=run(n.left),run(n.right)
  if isinstance(n.op,ast.Add):return a+b
  if isinstance(n.op,ast.Sub):return a-b
  if isinstance(n.op,ast.Mult):return a*b
  if isinstance(n.op,ast.Div):return a/b
  assert isinstance(n.op,ast.Pow)and b==int(b)and abs(b)<=5
  return a**int(b)
 return run(tree)
def verify(cases):
 count=0
 for c in cases:
  assert len(c['table']['rows'])==c['inputs']['stages']
  assert len(c['workings'])==16*c['inputs']['stages']+11
  for w in c['workings']:
   assert w['unit']and w['formula']and w['key']
   if w['result']is None:assert w['substitution'].startswith('Undefined');continue
   expected=expression(w['substitution']);actual=D(str(w['result']))
   floor=D('1e-15')if'residual'in w['key']else D('2e-10')if'error'in w['key']else D('1e-25')
   if w['key']=='Global volume residual':floor=D('3e-11')
   assert abs(actual-expected)<=max(floor,abs(expected)*D('5e-10')),(w,expected)
   count+=1
 return count
if __name__=='__main__':
 cases=json.load(open(sys.argv[1]));print(f'Passed {len(cases)} practical sets / {verify(cases)} independently evaluated worked substitutions')
