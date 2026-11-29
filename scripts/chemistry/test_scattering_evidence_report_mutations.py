import sys,re
from validate_scattering_evidence_report import verify
s=open(sys.argv[1]).read();verify(s);mutations=[]
for unit in ['m s⁻¹','Pa s','kg m⁻³','m³','mW','µW','mg','m⁻¹']:
 m=re.search(r'(<code>[^<]* = [^<]* )'+re.escape(unit)+r'(</code>)',s);assert m;mutations.append(s[:m.start()]+m.group(1)+'WRONG'+m.group(2)+s[m.end():])
for key in ['Radius','Stokes velocity','Particle Reynolds number','Sphere volume','Occupied band height','Occupied ray fraction','Suspended material','Deposited material','Persistent reference transmission','Settling reference side signal','Persistent reference background-corrected reading']:
 m=re.search(r'(<h4>'+re.escape(key)+r'</h4><p>.*?</p><code>)(.*?)( = )([^< ]+)( [^<]*</code>)',s);assert m
 for sub,result in [(m.group(2)+' + 1',m.group(4)),(m.group(2),'999999')]:mutations.append(s[:m.start()]+m.group(1)+sub+m.group(3)+result+m.group(5)+s[m.end():])
 if key in ['Radius','Sphere volume']:mutations.append(s[:m.start()]+m.group(1)+m.group(2)+m.group(3)+'0'+m.group(5)+s[m.end():])
for a,b in [('Physical time / s','FALSE time'),('Source-normalized observation / 1','FALSE observation'),('"guideSeconds":0','"guideSeconds":241'),('"collectionFraction":0.02','"collectionFraction":0.5')]:assert a in s;mutations.append(s.replace(a,b,1))
for i,m in enumerate(mutations):
 try:verify(m)
 except(AssertionError,ValueError,KeyError):continue
 raise AssertionError(f'Escaped report corruption {i}')
print(f'Rejected {len(mutations)} report result, formula, tiny-quantity, unit, header and provenance corruptions')
