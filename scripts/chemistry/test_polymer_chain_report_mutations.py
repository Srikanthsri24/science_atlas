import json,re,sys
from validate_polymer_chain_report import verify
text=open(sys.argv[1]).read();verify(text);mutations=[]
for key in ['thermal','spring','diffusion','tau','stressTau','eqRg2','meanRg2','msd3','msd2','sampleRe2','sampleRg2','sampleCentre3','sampleMode']:
 pattern=re.compile(r'(<article data-chain="[^"]+" data-working="'+key+r'">.*?<span data-result=")([^"]+)(">)([^<]+)',re.S)
 m=next(m for m in pattern.finditer(text) if float(m.group(2))>0)
 value=str(float(m.group(2))*1.02);mutations.append((key,text[:m.start(2)]+value+text[m.end(2):m.start(4)]+value+text[m.end(4):]))
mutations.append(('missing working',re.sub(r'<article data-chain="Reference" data-working="sampleRg2">.*?</article>','',text,count=1,flags=re.S)))
mutations.append(('wrong diffusion unit',text.replace(' nm2/ns</code>',' m2/s</code>',1)))
mutations.append(('wrong coordinate header',text.replace('Relative x / nm','Relative x / m',1)))
m=re.search(r'(<article data-chain="Reference" data-working="lambda">.*?<code>)(.*?)( = )',text,re.S)
mutations.append(('wrong eigenvalue substitution',text[:m.start(2)]+'999'+text[m.end(2):]))
p=re.search(r'(<script id="polymer-chain-record-inputs" type="application/json">)(.*?)(</script>)',text,re.S)
for label,key,value in [('wrong guide provenance','guideSeconds',15),('wrong stochastic seed','seed',135)]:
 r=json.loads(p.group(2));r['trials'][-1][key]=value;mutations.append((label,text[:p.start(2)]+json.dumps(r)+text[p.end(2):]))
mutations.append(('wrong requested observation time',text.replace('<td>15</td>','<td>16</td>',1)))
for name,changed in mutations:
 assert changed!=text,name
 try:verify(changed)
 except (AssertionError,ValueError,KeyError):pass
 else:raise AssertionError('Accepted corrupted paired-chain report '+name)
print(f'Rejected {len(mutations)} paired-chain report corruptions')
