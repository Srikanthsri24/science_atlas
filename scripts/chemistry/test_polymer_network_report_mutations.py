"""Require independent report checks to reject corrupt results and provenance."""
import re,sys
from validate_polymer_network_report import verify
html=open(sys.argv[1]).read();changes=[]
for key in ['activation','arrhenius','viscosity','stress','stressPa','area','force','totalModulus','initial','maxwellTime','retardation','viscous','strain','extension','stored','dissipation','work','energyClosure']:
 pattern=r'(<article[^>]*data-working="'+key+r'".*?<span data-result=")[^"]*'
 changes.append((key,re.sub(pattern,lambda m:m[1]+'99999',html,count=1,flags=re.S)))
changes.extend([('visible result',html.replace('>30000</span>','>99999</span>',1)),('formula unit',html.replace('</span> MPa s','</span> Pa s',1)),('header unit',html.replace('Physical extension / mm','Physical extension / cm',1)),('input provenance',html.replace('"elapsedSeconds":0','"elapsedSeconds":2',1)),('guide provenance',html.replace('"guideSeconds":0','"guideSeconds":60',1)),('substitution',html.replace('1000 * 30 =','1000 * 31 =',1))])
for title,bad in changes:
 assert bad!=html,title
 try:verify(bad)
 except (AssertionError,ValueError):continue
 raise AssertionError('Accepted corrupted '+title)
print(f'Rejected {len(changes)} deliberate report corruptions')
