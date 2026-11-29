"""Ensure independent numerical and practical auditors reject altered output evidence."""
import copy,json
from validate_molar_basis import verify
from validate_molar_basis_records import audit

base='reports/chemistry-expansion/CL-0150/'
cases=json.load(open(base+'numerical-cases.json'));records=json.load(open(base+'practical-cases.json'))
def leaves(value,path=()):
 if isinstance(value,dict):
  for k,v in value.items():yield from leaves(v,path+(k,))
 elif isinstance(value,list):
  for i,v in enumerate(value):yield from leaves(v,path+(i,))
 else:yield path,value
def replace(value,path,new):
 obj=value
 for k in path[:-1]:obj=obj[k]
 obj[path[-1]]=new
def corrupt(v):
 if v is None:return 1
 if isinstance(v,bool):return not v
 if isinstance(v,(int,float)):return v+max(1,abs(v)*.1)
 return str(v)+'CORRUPTED'
def rejects(fn,value):
 try:fn(value)
 except (AssertionError,KeyError,TypeError,ValueError,IndexError):return True
 return False
count_model=count_practical=0
# A full settled hydrate case exercises all non-null formula, component and readout fields.
index=next(i for i,row in enumerate(cases) if row['inputs']['specimen']=='pentahydrate' and row['inputs']['purity']==.3 and row['inputs']['seconds']==200 and row['inputs']['assumedForm']=='sulfate') if any(row['inputs']['specimen']=='pentahydrate' and row['inputs']['purity']==.3 and row['inputs']['seconds']==200 and row['inputs']['assumedForm']=='sulfate' for row in cases) else next(i for i,row in enumerate(cases) if row['inputs']['specimen']=='pentahydrate' and row['inputs']['purity']==.3 and row['inputs']['seconds']==200)
row=cases[index]
for path,v in leaves(row['state']):
 # Input echoes, prose and display metadata are checked elsewhere, not by the independent numerical reference.
 if path[0] in ['inputs','scope'] or path[-1] in ['name','formula']:continue
 mutant=copy.deepcopy(row);replace(mutant,('state',)+path,corrupt(v))
 assert rejects(lambda x:verify([x]),mutant),('Accepted corrupted model leaf',path)
 count_model+=1
row=records[index]
for i,w in enumerate(row['workings']):
 mutant=copy.deepcopy(row);mutant['workings'][i]['result']=corrupt(w['result']);assert rejects(audit,mutant),('Accepted corrupted working',w['key']);count_practical+=1
for i,t in enumerate(row['tables']):
 for j,v in enumerate(t['rows'][0]):
  mutant=copy.deepcopy(row);mutant['tables'][i]['rows'][0][j]=corrupt(v);assert rejects(audit,mutant),('Accepted corrupted table',i,j);count_practical+=1
print(f'Rejected {count_model} altered model leaves and {count_practical} altered practical results/cells')
