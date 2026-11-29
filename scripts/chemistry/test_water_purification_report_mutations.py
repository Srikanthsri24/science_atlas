"""Verify that corrupted treatment results/provenance/units cannot pass the report audit."""
import sys,re,json
from validate_water_purification_report import verify
text=open(sys.argv[1]).read();verify(text);mutations=[]
for match in list(re.finditer(r'<span data-result="([^"]+)">([^<]+)</span>',text)):
 if match.group(1)!='null':
  a,b=match.span();bad=f'<span data-result="{float(match.group(1))+123}">{float(match.group(2))+123}</span>';mutations.append(text[:a]+bad+text[b:])
 if len(mutations)==12:break
for old,new in [('Current outlet dye / mg L−1','Current outlet dye / g L−1'),('Ideal latent contribution / J','Total energy / J'),('Assay location','Guaranteed safe water'),('2256.4','225.64')]:
 assert old in text;mutations.append(text.replace(old,new,1))
payload=re.search(r'(<script id="purification-record-inputs" type="application/json">)(.*?)(</script>)',text,re.S);record=json.loads(payload.group(2))
for field,value in [('method','distill'),('volumeMl',101),('progress',.25),('saltMg',0),('guideSeconds',30),('sequenceSeconds',70)]:
 q=json.loads(payload.group(2));q['trials'][0][field]=value;mutations.append(text[:payload.start(2)]+json.dumps(q)+text[payload.end(2):])
# The collector sample must never be relabelled as the batch.
mutations.append(text.replace('<td>collector</td>','<td>batch</td>',1))
for i,bad in enumerate(mutations):
 try:verify(bad)
 except(AssertionError,ValueError,KeyError,IndexError,ZeroDivisionError,TypeError):continue
 raise AssertionError(f'Mutation {i+1} escaped the report oracle')
print(f'Rejected {len(mutations)} result, unit, assay-location and provenance corruptions')
