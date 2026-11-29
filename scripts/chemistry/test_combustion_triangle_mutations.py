import copy,json
from pathlib import Path
from validate_combustion_triangle import validate
p=Path('reports/chemistry-expansion/CL-0127');payload=json.loads((p/'core-reference-fixtures.json').read_text())
def case(predicate):return next(i for i,c in enumerate(payload['cases'])if predicate(c))
hot=case(lambda c:c.get('guideSeconds')==69);cold=case(lambda c:c.get('guideSeconds')==0);tail=case(lambda c:0<c['state']['bodyJ']<1e-20);tiny=case(lambda c:0<c['state']['lossJ']<1e-15)
def update(x,i,**kwargs):x['cases'][i]['state'].update(**kwargs)
mutations={
 'igniter removal falsely extinguishes':lambda x:update(x,hot,burning=False),
 'cold reactants spontaneously burn':lambda x:update(x,cold,burnedMol=.001),
 'fuel stock restored after use':lambda x:update(x,hot,fuelRemainingMol=.002),
 'oxygen stoichiometry omitted':lambda x:update(x,hot,oxygenRemainingMol=.004),
 'positive cooling tail erased':lambda x:update(x,tail,bodyJ=0),
 'tiny positive heat loss erased':lambda x:update(x,tiny,lossJ=0),
 'reference node temperature fabricated':lambda x:update(x,hot,bodyK=3000),
 'liquid water heat substituted':lambda x:update(x,hot,chemicalJ=x['cases'][hot]['state']['burnedMol']*890000),
 'unretained energy omitted':lambda x:update(x,hot,exportedJ=0),
 'carbon account corrupted':lambda x:update(x,hot,carbonFinalMol=1),
 'hydrogen account corrupted':lambda x:update(x,hot,hydrogenFinalMol=1),
 'oxygen account corrupted':lambda x:update(x,hot,oxygenFinalMol=1),
 'chronological interval dropped':lambda x:x['cases'][hot]['state']['intervals'].pop(),
 'event relabelled':lambda x:x['cases'][hot]['state']['intervals'][0].update(event='stock exhausted'),
 'past time rewritten':lambda x:x['cases'][hot]['state']['intervals'][-1].update(startS=0),
 'retained energy double counted':lambda x:update(x,hot,bodyJ=x['cases'][hot]['state']['bodyJ']+x['cases'][hot]['state']['retainedJ']),
}
passed=[]
for label,mutate in mutations.items():
 fixture=copy.deepcopy(payload);mutate(fixture)
 try:validate(fixture)
 except(AssertionError,KeyError,ValueError):passed.append(label)
 else:raise AssertionError('Validator accepted '+label)
(p/'core-mutation-checks.json').write_text(json.dumps({'count':len(passed),'rejected':passed},indent=2)+'\n');print('PASS',len(passed),'corruptions rejected')
