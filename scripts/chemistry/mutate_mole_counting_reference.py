"""Exercise corruption detection for each independently verified leaf, including exact integer strings."""
import copy,json
from validate_mole_counting import verify,reference
rows=json.load(open('reports/chemistry-expansion/CL-0149/numerical-cases.json'))
chosen=[rows[0],next(r for r in rows if r['inputs']['materialA']=='water'and r['inputs']['materialB']=='salt'and r['inputs']['seconds']==70 and r['inputs']['massG']==50),rows[-1]]
def leaves(x,path=()):
 if isinstance(x,dict):
  for k,v in x.items():yield from leaves(v,path+(k,))
 elif isinstance(x,list):
  for i,v in enumerate(x):yield from leaves(v,path+(i,))
 else:yield path,x
count=0
for row in chosen:
 verify([row])
 for path,value in leaves(reference(row['inputs'])):
  bad=copy.deepcopy(row);target=bad['state']
  for k in path[:-1]:target=target[k]
  if value is None:target[path[-1]]=123
  elif isinstance(value,bool):target[path[-1]]=not value
  elif isinstance(value,str):target[path[-1]]=value+'x'
  else:target[path[-1]]=float(value)*1.01+1 # material numeric perturbation; +1 alone is below float spacing for macroscopic counts
  try:verify([bad])
  except (AssertionError,KeyError):count+=1
  else:raise AssertionError(f'Corruption escaped {path}')
print(f'Rejected {count} changed independently verified model leaves, including count numerators/denominators and SI integer strings')
