import copy,json,sys
from validate_carbon_adsorption import check
doc=json.load(open(sys.argv[1]));check(doc);mutations=[]
for key in ['equilibriumMgL','equilibriumAdsorbedMg','equilibriumDissolvedMg','adsorbedMg','dissolvedMg','donorMl','receiverMl','donorDissolvedMg','receiverDissolvedMg','filterCarbonG','filterAdsorbedMg','loadingMgG','occupiedFraction','removalPercent','absorbance','transmissionPercent']:
 changed=copy.deepcopy(doc);s=next(c['output'] for c in changed['cases'] if c['output'][key] is not None and c['output'][key]>0);s[key]*=1.02;mutations.append((key,changed))
changed=copy.deepcopy(doc);changed['cases'][0]['output']['filtrateMgL']=0;mutations.append(('reading without clear filtrate',changed))
for name,changed in mutations:
 try:check(changed)
 except (AssertionError,ValueError,KeyError):pass
 else:raise AssertionError('Accepted adsorption corruption '+name)
print(f'Rejected {len(mutations)} adsorption/contact/separation corruptions')
