import fs from'node:fs';import assert from'node:assert/strict';import{execFileSync}from'node:child_process';import{loadTs}from'../../../tests/load-ts.mjs';
const M=await loadTs('src/lib/chemistry/doubleDisplacement.ts'),cases=[];
for(let i=0;i<1000;i++){const ratio=i%2?2:1,ksp=ratio===2?8.5e-9:1.1e-10,V=.01+(i%141)*.001,a=(i%23===0?1e-6:(i%201)*.001)*(.01+(i%9)*.005),b=(i%29===0?1e-6:(i*17%201)*.001)*(.01+(i*3%9)*.005);cases.push({a,b,V,ratio,ksp})}
const oracle=JSON.parse(execFileSync('python3',['-c',String.raw`
import sys,json
from decimal import Decimal,localcontext
rows=json.load(sys.stdin);out=[]
with localcontext() as ctx:
 ctx.prec=96
 for row in rows:
  A=Decimal(str(row['a']));B=Decimal(str(row['b']));V=Decimal(str(row['V']));r=row['ratio'];K=Decimal(str(row['ksp']))
  Q=(A/V)*(B/V)**r
  if Q<=K:x=Decimal(0)
  else:
   lo=Decimal(0);hi=min(A,B/r)
   for _ in range(256):
    mid=(lo+hi)/2;value=((A-mid)/V)*((B-r*mid)/V)**r
    if value>K:lo=mid
    else:hi=mid
   x=(lo+hi)/2
  out.append({'extent':str(x),'cation':str(A-x),'anion':str(B-r*x)})
print(json.dumps(out))
`],{input:JSON.stringify(cases),encoding:'utf8',maxBuffer:4e6}));
let maximumRelativeFreeIonError=0,maximumAbsoluteExtentError=0;
for(let i=0;i<cases.length;i++){const q=cases[i],actual=M.precipitationEquilibrium(q.a,q.b,q.V,q.ratio,q.ksp),ref=oracle[i];for(const[key,name]of[['cationMol','cation'],['anionMol','anion']]){const expected=Number(ref[name]),d=Math.abs(actual[key]-expected);if(expected!==0){maximumRelativeFreeIonError=Math.max(maximumRelativeFreeIonError,d/Math.abs(expected));assert.ok(d/Math.abs(expected)<1e-10)}else assert.equal(actual[key],0)}const d=Math.abs(actual.extentMol-Number(ref.extent));maximumAbsoluteExtentError=Math.max(maximumAbsoluteExtentError,d);assert.ok(d<1e-14)}
const out={cases:cases.length,independentOracle:'Python Decimal precision96,256iterations in extent space; application solves stable remaining-ion space',maximumRelativeFreeIonError,maximumAbsoluteExtentError,tolerances:{relativeFreeIon:1e-10,absoluteExtentMol:1e-14},scope:'Numerical consistency under the chosen ideal concentration model, not experimental accuracy or certified Ksp'};fs.writeFileSync('reports/chemistry-redesign/CL-0171/equilibrium-independent-audit.json',JSON.stringify(out,null,2)+'\n');console.log(out);
