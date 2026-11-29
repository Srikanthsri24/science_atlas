"""Deliberately break independent inventory fixtures; every mutation must fail."""
import copy,json
from pathlib import Path
from validate_atom_balance import validate
payload=json.loads(Path('reports/chemistry-expansion/CL-0126/core-reference-fixtures.json').read_text())
balanced=next(i for i,c in enumerate(payload['cases'])if c['inputs']==dict(hydrogen=2,oxygen=1,water=2,mapping=.375))
def setstate(x,key,value):x['cases'][balanced]['state'][key]=value
mutations={
 'empty equation accepted':lambda x:x['cases'][0]['state'].update(balanced=True),
 'invented balanced result':lambda x:x['cases'][3]['state'].update(balanced=True),
 'wrong primitive ratio':lambda x:setstate(x,'primitive',dict(hydrogen=1,oxygen=1,water=1)),
 'wrong reduction divisor':lambda x:setstate(x,'divisor',2),
 'missing atom':lambda x:x['cases'][balanced]['state']['reactants'].pop(),
 'changed element':lambda x:x['cases'][balanced]['state']['products'][0].update(element='H'),
 'duplicated correspondence':lambda x:x['cases'][balanced]['state']['pairs'][1].update(**x['cases'][balanced]['state']['pairs'][0]),
 'wrong token identity':lambda x:x['cases'][balanced]['state']['tokens'][0].update(element='O'),
 'frozen token motion':lambda x:x['cases'][balanced]['state']['tokens'][0].update(progress=0),
 'invented unmatched atom':lambda x:x['cases'][balanced]['state']['unmatchedReactants'].append(dict(id='invented',molecule='invented',element='H')),
 'wrong element difference':lambda x:x['cases'][balanced]['state']['differences'].update(H=1),
 'wrong guide coefficient':lambda x:x['guide'][200]['inputs'].update(water=1),
 'premature recordable':lambda x:x['guide'][120].update(recordable=True),
 'missing offered combination':lambda x:x['cases'].pop(),
}
passed=[]
for label,mutate in mutations.items():
 fixture=copy.deepcopy(payload);mutate(fixture)
 try:validate(fixture)
 except (AssertionError,KeyError,StopIteration,ValueError):passed.append(label)
 else:raise AssertionError('Validator accepted '+label)
Path('reports/chemistry-expansion/CL-0126/core-mutation-checks.json').write_text(json.dumps({'rejected':passed,'count':len(passed)},indent=2)+'\n')
print('PASS',len(passed),'corruptions rejected')
