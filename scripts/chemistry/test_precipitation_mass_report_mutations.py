import json,re,sys
from validate_precipitation_mass_report import verify
text=open(sys.argv[1]).read();verify(text);mutations=[]
for m in list(re.finditer(r'<span data-result="([^"]+)">([^<]+)</span>',text))[:15]:mutations.append(text[:m.start()]+f'<span data-result="{float(m.group(1))+1}">{float(m.group(2))+1}</span>'+text[m.end():])
for old,new in [('Selected boundary','Unspecified boundary'),('AgCl solid / g','AgCl solid / mg'),('Applied tare / g','Applied tare / kg'),('Reading change / g','Reading change / N'),('Ksp 1.8e−10','Ksp 1.8e−5'),('143.318','1433.18')]:assert old in text;mutations.append(text.replace(old,new,1))
m=re.search(r'(<script id="precipitation-mass-record-inputs" type="application/json">)(.*?)(</script>)',text,re.S)
for field,value in [('boundary','receiver'),('tareMode','prepared'),('receiverTareG',20),('stockHardwareG',250),('silverFraction',.5),('guideSeconds',30),('sequenceSeconds',80)]:
 r=json.loads(m.group(2));r['trials'][0][field]=value;mutations.append(text[:m.start(2)]+json.dumps(r)+text[m.end(2):])
for i,bad in enumerate(mutations):
 try:verify(bad)
 except(AssertionError,ValueError,KeyError,IndexError,TypeError,ZeroDivisionError):continue
 raise AssertionError(f'Corruption {i+1} escaped the report audit')
print(f'Rejected {len(mutations)} result, unit, reference, boundary and provenance corruptions')
