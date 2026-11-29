import json,re,sys
from validate_biodegradation_report import verify
text=open(sys.argv[1]).read();verify(text);mutations=[]
for key in ['substrate','fine','biomass','respired','co2','theoretical','net','blank','gross','uncaptured','corrected','mineralized','convolution','respirationRate','fragmented']:
 pattern=re.compile(r'(<article data-working="'+key+r'">.*?<span data-result=")([^"]+)(">)([^<]+)',re.S)
 m=next(m for m in pattern.finditer(text) if m.group(2)!='null' and float(m.group(2))>0)
 value=str(float(m.group(2))*1.02);mutations.append((key,text[:m.start(2)]+value+text[m.end(2):m.start(4)]+value+text[m.end(4):]))
mutations.append(('missing calculation',re.sub(r'<article data-working="blank">.*?</article>','',text,count=1,flags=re.S)))
mutations.append(('wrong carbon unit',text.replace(' mg C</code>',' mg CO2</code>',1)))
mutations.append(('attribute corruption',text.replace('data-result="0"','data-result="1"',1)))
mutations.append(('wrong reference heading',text.replace('<h4>Susceptible reference</h4>','<h4>Persistent reference</h4>',1)))
m=re.search(r'(<article data-working="co2">.*?<code>)(.*?)( = )',text,re.S)
mutations.append(('wrong molar-mass substitution',text[:m.start(2)]+'999'+text[m.end(2):]))
p=re.search(r'(<script id="biodegradation-record-inputs" type="application/json">)(.*?)(</script>)',text,re.S);r=json.loads(p.group(2));r['trials'][-1]['guideSeconds']=90
mutations.append(('guide provenance',text[:p.start(2)]+json.dumps(r)+text[p.end(2):]))
for name,changed in mutations:
 assert changed!=text,name
 try:verify(changed)
 except (AssertionError,ValueError,KeyError):pass
 else:raise AssertionError('Accepted carbon report corruption '+name)
print(f'Rejected {len(mutations)} carbon-pathway report corruptions')
