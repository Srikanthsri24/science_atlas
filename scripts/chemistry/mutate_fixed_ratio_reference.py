"""Prove the independent verifier detects corrupted balances, clocks, ratios and flags."""
import json,copy
from validate_fixed_ratio import verify
rows=json.load(open('reports/chemistry-expansion/CL-0148/numerical-cases.json'));checked=0
for row in [rows[0],next(r for r in rows if r['inputs']['massBG']==5 and r['inputs']['completionB']==.5 and r['inputs']['seconds']==220),rows[-1]]:
 verify([row])
 for target in [None,0,1]:
  original=row['state']if target is None else row['state']['samples'][target]
  for key,value in original.items():
   if isinstance(value,(dict,list))or key=='scope':continue
   bad=copy.deepcopy(row);obj=bad['state']if target is None else bad['state']['samples'][target]
   if value is None:obj[key]=123
   elif isinstance(value,bool):obj[key]=not value
   elif isinstance(value,(int,float)):obj[key]=value+1
   else:obj[key]='corrupted'
   try:verify([bad])
   except (AssertionError,KeyError):checked+=1
   else:raise AssertionError(f'Corruption escaped: {target} {key}')
print(f'Rejected {checked} altered model/reference export fields across initial, partial and complete references')
