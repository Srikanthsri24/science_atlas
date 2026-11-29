"""Independent integer inventory and null-space reference; no JS model imports."""
import json, math, sys
from itertools import product
from collections import Counter
from pathlib import Path

def validate(payload):
    assert len(payload['cases']) == 1029
    assert {(c['inputs']['hydrogen'],c['inputs']['oxygen'],c['inputs']['water'],c['inputs']['mapping']) for c in payload['cases']} == set(product(range(7),range(7),range(7),[0,.375,1]))
    assert [s['seconds'] for s in payload['guide']] == [i/2 for i in range(361)]
    # Element-incidence matrix columns H2, O2, -H2O. A null-space
    # direction is the cross product of the two independent element rows.
    rows = [(2, 0, -2), (0, 2, -1)]
    a, b = rows
    direction = (a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0])
    divisor = math.gcd(*direction)
    primitive = tuple(v//divisor for v in direction)
    assert primitive == (2, 1, 2)
    for case in payload['cases']:
        q, s = case['inputs'], case['state']
        assert s['inputs'] == q
        coeff = (q['hydrogen'], q['oxygen'], q['water'])
        assert all(type(v) is int and 0<=v<=6 for v in coeff)
        assert math.isfinite(q['mapping']) and 0<=q['mapping']<=1
        residuals = [sum(v*c for v, c in zip(row, coeff)) for row in rows]
        balanced = any(coeff) and all(v == 0 for v in residuals)
        assert s['balanced'] == balanced and s['empty'] == (not any(coeff))
        left, right = s['reactants'], s['products']
        assert len({v['id'] for v in left+right}) == len(left+right)
        assert dict(Counter(v['element'] for v in left)) == {e:n for e,n in [('H',2*coeff[0]),('O',2*coeff[1])] if n}
        assert dict(Counter(v['element'] for v in right)) == {e:n for e,n in [('H',2*coeff[2]),('O',coeff[2])] if n}
        assert len(set(v['molecule'] for v in left)) == coeff[0]+coeff[1]
        assert len(set(v['molecule'] for v in right)) == coeff[2]
        for element, residual in zip(['H', 'O'], residuals):
            assert s['differences'][element] == -residual
            assert s['counts'][element] == {'left': sum(v['element']==element for v in left), 'right': sum(v['element']==element for v in right)}
        if balanced:
            assert tuple(s['primitive'][k] for k in ['hydrogen', 'oxygen', 'water']) == primitive
            assert s['divisor'] == math.gcd(*coeff)
        else:
            assert s['primitive'] is None and s['divisor'] is None
        pairs = s['pairs']; seen_left, seen_right = set(), set()
        for pair, token in zip(pairs, s['tokens']):
            assert pair['from'] not in seen_left and pair['to'] not in seen_right
            seen_left.add(pair['from']); seen_right.add(pair['to'])
            l = next(v for v in left if v['id']==pair['from']); r = next(v for v in right if v['id']==pair['to'])
            assert l['element']==r['element']==pair['element']==token['element']
            assert pair['from']==token['from'] and pair['to']==token['to']
            assert abs(token['progress']-min(1,max(0,q['mapping']*len(pairs)-len(seen_left)+1))) < 1e-12
        assert len(s['tokens'])==len(pairs)
        assert {v['id']for v in s['unmatchedReactants']} == {v['id']for v in left}-seen_left
        assert {v['id']for v in s['unmatchedProducts']} == {v['id']for v in right}-seen_right
        assert len(pairs)==sum(min(sum(v['element']==e for v in left),sum(v['element']==e for v in right))for e in ['H','O'])
    for sample in payload['guide']:
        t=sample['seconds'];q=sample['inputs']
        assert q=={'hydrogen':1 if t<30 else 2,'oxygen':1,'water':1 if t<50 else 2,'mapping':min(1,max(0,(t-60)/75))}
        assert sample['recordable']==(t>=165) and sample['caption']
    return {'cases':len(payload['cases']),'guideSamples':len(payload['guide'])}

if __name__=='__main__':
    print('PASS',json.dumps(validate(json.loads(Path(sys.argv[1] if len(sys.argv)>1 else 'reports/chemistry-expansion/CL-0126/core-reference-fixtures.json').read_text()))))
