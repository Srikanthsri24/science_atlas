"""Require independent report verification to reject wrong arithmetic, units and validity."""
import re,sys
from validate_alloy_composition_report import verify
html=open(sys.argv[1]).read();changes=[]
for key in ['cuMass','znMass','massPercent','cuMol','znMol','atomFraction','additiveVolume','volumeFraction','shape','multiplier','excess','volume','chosenDensity','radius','area','subFraction','subVolume','level','weight','buoyancy','tension','reconstructed']:
 pattern=r'(<article[^>]*data-working="'+key+r'".*?<span data-result=")[^"]*';changes.append((key,re.sub(pattern,lambda m:m[1]+'9999',html,count=1,flags=re.S)))
changes.extend([('printed result',html.replace('>70</span>','>71</span>',1)),('working unit',html.replace('</span> g/mL','</span> kg/mL',1)),('header unit',html.replace('Submerged volume / mL','Submerged volume / L',1)),('partial validity',html.replace('Undefined</span> g/mL','8.321</span> g/mL',1)),('guide provenance',html.replace('"guideSeconds":0','"guideSeconds":60',1)),('sequence provenance',html.replace('"sequenceSeconds":30','"sequenceSeconds":60',1)),('input composition',html.replace('"zincMassFraction":0.3','"zincMassFraction":0.31',1))])
for title,bad in changes:
 assert bad!=html,title
 try:verify(bad)
 except (AssertionError,ValueError):continue
 raise AssertionError('Accepted corrupted '+title)
print(f'Rejected {len(changes)} deliberate report arithmetic/unit/provenance corruptions')
