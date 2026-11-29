import json,re,sys
from validate_combustion_channels_report import verify
text=open(sys.argv[1]).read();verify(text);mutations=[]
for key in ['fuel','capacity','extent','water','enthalpy','release','carbonAfter','hydrogenAfter','oxygenAfter']:
 pattern=re.compile(r'(<article data-working="'+key+r'">.*?<span data-result=")([^"]+)(">)([^<]+)',re.S)
 match=next(m for m in pattern.finditer(text) if float(m.group(2))!=0)
 new=str(float(match.group(2))*1.1)
 mutations.append((key,text[:match.start(2)]+new+text[match.end(2):match.start(4)]+new+text[match.end(4):]))
mutations.append(('missing working',re.sub(r'<article data-working="release">.*?</article>','',text,count=1,flags=re.S)))
mutations.append(('wrong unit',text.replace('J</code>','kJ</code>',1)))
mutations.append(('changed substitution',text.replace('min(0.001, 0.002 / 2)','min(0.001, 0.002 / 3)',1)))
payload=re.search(r'(<script id="combustion-channels-record-inputs" type="application/json">)(.*?)(</script>)',text,re.S)
r=json.loads(payload.group(2));r['trials'][-1]['channel']='complete'
mutations.append(('guide provenance',text[:payload.start(2)]+json.dumps(r)+text[payload.end(2):]))
for name,changed in mutations:
 assert changed!=text,name
 try:verify(changed)
 except (AssertionError,ValueError,KeyError):pass
 else:raise AssertionError('Accepted report corruption: '+name)
print(f'Rejected {len(mutations)} report corruptions')
