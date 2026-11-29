import json,re,sys
from validate_fuel_calorimetry_report import verify
text=open(sys.argv[1]).read();verify(text);mutations=[]
for key in ['reference','burned','waterHeat','canHeat','heatingLoss','coolingLoss','reconstructed','temperature']:
 pattern=re.compile(r'(<article data-working="'+key+r'">.*?<span data-result=")([^"]+)(">)([^<]+)',re.S)
 m=next(m for m in pattern.finditer(text) if m.group(2)!='null' and float(m.group(2))>0)
 value=str(float(m.group(2))*1.02);mutations.append((key,text[:m.start(2)]+value+text[m.end(2):m.start(4)]+value+text[m.end(4):]))
mutations.append(('missing calculation',re.sub(r'<article data-working="waterHeat">.*?</article>','',text,count=1,flags=re.S)))
mutations.append(('wrong joule unit',text.replace(' J</code>',' kJ</code>',1)))
mutations.append(('attribute-only corruption',text.replace('data-result="0"','data-result="1"',1)))
mutations.append(('wrong substitution',text.replace('100 * 4.18','100 * 4.81',1)))
p=re.search(r'(<script id="fuel-calorimetry-record-inputs" type="application/json">)(.*?)(</script>)',text,re.S)
r=json.loads(p.group(2));r['trials'][-1]['guideSeconds']=40
mutations.append(('guide provenance',text[:p.start(2)]+json.dumps(r)+text[p.end(2):]))
for name,changed in mutations:
 assert changed!=text,name
 try:verify(changed)
 except (AssertionError,ValueError,KeyError):pass
 else:raise AssertionError('Accepted report corruption '+name)
print(f'Rejected {len(mutations)} calorimetry report corruptions')
