import sys,re
from validate_regular_solid_report import verify
s=open(sys.argv[1]).read();verify(s);mutations=[]
for label in ['mm²','g cm⁻³','kg m⁻³','g² cm⁻⁶','cm³','cm⁻³']:
 match=re.search(r'(<code>[^<]* = [^<]* )'+re.escape(label)+r'(</code>)',s);assert match
 mutations.append(s[:match.start()]+match.group(1)+'WRONG'+match.group(2)+s[match.end():])
for key in ['Corrected length','Specimen mass','Rectangular volume','Density','Combined density variance','Shared-zero sensitivity','Combined standard uncertainty','Expanded uncertainty']:
 pattern=r'(<h4>'+re.escape(key)+r'</h4><p>.*?</p><code>)(.*?)( = )([^< ]+)( [^<]*</code>)';m=re.search(pattern,s);assert m
 for sub,result in [(m.group(2)+' + 1',m.group(4)),(m.group(2),'999999')]:mutations.append(s[:m.start()]+m.group(1)+sub+m.group(3)+result+m.group(5)+s[m.end():])
for a,b in [('Displayed L / mm','FALSE L / mm'),('Variance contribution / g² cm⁻⁶','FALSE variance'),('"guideSeconds":180','"guideSeconds":181'),('"lengthStepMm":0.1','"lengthStepMm":0.3')]:assert a in s;mutations.append(s.replace(a,b,1))
for i,m in enumerate(mutations):
 try:verify(m)
 except(AssertionError,ValueError,KeyError):continue
 raise AssertionError(f'Report corruption escaped {i}')
print(f'Rejected {len(mutations)} report result, formula, unit, header and provenance corruptions')
