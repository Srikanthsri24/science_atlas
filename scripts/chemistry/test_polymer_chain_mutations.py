import copy,json,sys
from validate_polymer_chain import check
r=json.load(open(sys.argv[1]));check(r);mutations=[]
for field in ['springNPerM','diffusionM2S','diffusionNm2Ns','amplitudeTauNs','stressTauNs','eigenvalue','equilibriumRg2Nm2','equilibriumRe2Nm2','modeMeanNm','meanRg2Nm2','centreMsd3DNm2','centreMsd2DNm2']:
 c=copy.deepcopy(next(c for c in r['cases'] if c['output'][field]>1e-100));c['output'][field]*=1.02;mutations.append((field,c))
for field in ['lambda','tauNs','stressTauNs','variancePerAxisNm2']:
 c=copy.deepcopy(r['cases'][0]);c['output']['modes'][0][field]*=1.02;mutations.append(('mode '+field,c))
c=copy.deepcopy(r['cases'][0]);c['output']['modes'].pop();mutations.append(('missing mode',c))
c=copy.deepcopy(r['cases'][0]);c['transitions'][1]['varianceNm2']=-1;mutations.append(('negative transition variance',c))
c=copy.deepcopy(r['cases'][0]);c['transitions'][0]['varianceNm2']=1e-10;mutations.append(('noise at zero time',c))
for name,c in mutations:
 try:check({'cases':[c]})
 except (AssertionError,KeyError,ValueError):pass
 else:raise AssertionError('Accepted corrupted chain reference: '+name)
print(f'Rejected {len(mutations)} statistical-chain state, mode, projection and transition corruptions')
