"""Check that changed model quantities and worked results are rejected."""
import copy,json
from validate_closed_reaction import verify as verify_state
from validate_closed_reaction_record import verify as verify_record
states=json.load(open('reports/chemistry-expansion/CL-0147/numerical-cases.json'));records=json.load(open('reports/chemistry-expansion/CL-0147/record-cases.json'));count=0
for idx in [0,100,400,831,850,1000,1140]:
 for key in ['released','arrived','extentMol','cupG','inFlightG','acidRemainingG','formedWaterG','co2G','currentGrossG','totalPressureKPa','gasMol','condensedG']:
  bad=copy.deepcopy(states[idx]);bad['state'][key]+=max(.01,abs(bad['state'][key])*.1)
  try:verify_state([bad])
  except AssertionError:count+=1
  else:raise AssertionError(('accepted state mutation',idx,key))
 for j,w in enumerate(records[idx]['workings']):
  if w['result']is None:continue
  bad=copy.deepcopy(records[idx]);bad['workings'][j]['result']+=max(.01,abs(w['result'])*.1)
  try:verify_record([bad])
  except AssertionError:count+=1
  else:raise AssertionError(('accepted worked-result mutation',idx,j))
print(f'Rejected all {count} altered model quantities and worked results')
