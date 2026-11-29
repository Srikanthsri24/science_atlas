import json,re,sys
from validate_oil_cleanup_report import verify
text=open(sys.argv[1]).read();verify(text);mutations=[]
for key in ['capacity','endpoint','retainedOil','freeOil','recoveredOil','film','actualPour','receiverOil','receiverWater','donorOil','donorWater','wetMass','apparentGain','correctedGain','oilFraction','totalRecovered','totalPercent']:
 pattern=re.compile(r'(<article data-working="'+key+r'">.*?<span data-result=")([^"]+)(">)([^<]+)',re.S)
 m=next(m for m in pattern.finditer(text) if m.group(2)!='null' and float(m.group(2))>.01)
 value=str(float(m.group(2))*1.02);mutations.append((key,text[:m.start(2)]+value+text[m.end(2):m.start(4)]+value+text[m.end(4):]))
mutations.append(('missing calculation',re.sub(r'<article data-working="film">.*?</article>','',text,count=1,flags=re.S)))
mutations.append(('wrong mass unit',text.replace(' g</code>',' mL</code>',1)))
mutations.append(('attribute only',text.replace('data-result="8.5"','data-result="9"',1)))
m=re.search(r'(<article data-working="capacity">.*?<code>)(.*?)( = )',text,re.S)
mutations.append(('wrong substitution',text[:m.start(2)]+'999'+text[m.end(2):]))
p=re.search(r'(<script id="oil-cleanup-record-inputs" type="application/json">)(.*?)(</script>)',text,re.S)
for name,key,value in [('guide provenance','guideSeconds',90),('wrong preparatory pose','preTilt',.5)]:
 r=json.loads(p.group(2));r['trials'][-1][key]=value;mutations.append((name,text[:p.start(2)]+json.dumps(r)+text[p.end(2):]))
# Corrupt the numeric phase observation table without touching calculations.
m=re.search(r'(<td>1</td><td>102\.581[^<]*</td>)',text)
# General first table cell corruption is still checked against the input-only payload.
mutations.append(('observation table',text.replace('<td>100</td>','<td>101</td>',1)))
for name,changed in mutations:
 assert changed!=text,name
 try:verify(changed)
 except (AssertionError,ValueError,KeyError):pass
 else:raise AssertionError('Accepted oil cleanup report corruption '+name)
print(f'Rejected {len(mutations)} oil cleanup report corruptions')
