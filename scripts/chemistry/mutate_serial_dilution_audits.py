"""Ensure independent audits reject altered numerical and worked-result evidence."""
import copy,json
from validate_serial_dilution import verify as verify_state
from validate_serial_dilution_record import verify as verify_record
states=json.load(open('reports/chemistry-expansion/CL-0146/numerical-cases.json'));records=json.load(open('reports/chemistry-expansion/CL-0146/record-cases.json'));n=0
for idx in [0,41,200,575,700,850,856]:
 case=states[idx]
 for key in ['actualAliquotMl','actualPreparedMl','stockVolumeMl','pipetteMl','inFlightMl','currentVolumeMl','currentMoles','finalIdealMixedM','finalNominalM','finalVolumeFactor']:
  bad=copy.deepcopy(case);bad['state'][key]+=max(.01,abs(bad['state'][key])*.1)
  try:verify_state([bad])
  except AssertionError:n+=1
  else:raise AssertionError(('accepted state corruption',idx,key))
 for j,w in enumerate(records[idx]['workings']):
  if w['result']is None:continue
  bad=copy.deepcopy(records[idx]);bad['workings'][j]['result']+=max(.01,abs(w['result'])*.1)
  try:verify_record([bad])
  except AssertionError:n+=1
  else:raise AssertionError(('accepted calculation corruption',idx,j))
print(f'Rejected all {n} altered model and worked-calculation results')
