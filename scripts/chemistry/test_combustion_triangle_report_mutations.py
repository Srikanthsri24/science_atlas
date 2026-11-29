import json,re
from pathlib import Path
from validate_combustion_triangle_report import Report,validate
p=Path('reports/chemistry-expansion/CL-0127');html=(p/'report-fixture.html').read_text();parsed=Report();parsed.feed(html);checks=[]
def reject(label,changed):
 assert changed!=html
 try:validate(changed)
 except(AssertionError,ValueError,TypeError,KeyError,ZeroDivisionError):checks.append(label)
 else:raise AssertionError('Validator accepted '+label)
def replace(label,old,new):
 assert old in html,label
 reject(label,html.replace(old,new,1))
replace('node falsely labelled flame temperature','<th>Reference node (K)</th>','<th>Flame temperature (K)</th>')
replace('manual snapshot falsely verified','<td>Manual reference-burner snapshot</td>','<td>Verified guided reference</td>')
replace('guide time forged','"guideSeconds":169.9','"guideSeconds":170')
replace('oxygen stoichiometry changed','nOleft = nO0 - 2×x','nOleft = nO0 - x')
replace('gas water convention changed','dH = (HfCO2 + 2×HfH2Ogas - HfCH4) × 1000','dH = (HfCO2 + 2×HfH2Oliquid - HfCH4) × 1000')
for label,key,predicate,new in [
 ('methane amount erased','extent',lambda b:float(b['result'].split()[0])>0,'0 mol'),
 ('oxygen remaining fabricated','oxygenRemaining',lambda b:True,'1 mol'),
 ('igniter input erased','ignition',lambda b:float(b['result'].split()[0])>0,'0 J'),
 ('unretained export omitted','exported',lambda b:float(b['result'].split()[0])>0,'0 J'),
 ('tiny positive loss erased','loss',lambda b:0<float(b['result'].split()[0])<1e-15,'0 J'),
 ('reference release convention corrupted','enthalpy',lambda b:True,'-890000 J/mol'),
 ('retained heat double counted','retained',lambda b:float(b['result'].split()[0])>0,'999 J'),
 ('node energy fabricated','interval0:node',lambda b:True,'999 J'),
 ('numerical residual invented','residual',lambda b:True,'1 J'),
 ('thermal threshold changed','threshold',lambda b:True,'200 J'),
]:
 b=next(b for b in parsed.blocks if b['key']==key and predicate(b));m=re.search(rf'<article data-trial="{b["trial"]}" data-key="{re.escape(key)}">.*?</article>',html,re.S);assert m
 changed=re.sub(r'<p class="result">[^<]+</p>',f'<p class="result">{new}</p>',m.group());reject(label,html[:m.start()]+changed+html[m.end():])
for key in ['oxygenRemaining','interval0:decay','interval0:relaxation','interval0:lossKernel']:
 b=next(b for b in parsed.blocks if b['key']==key);m=re.search(rf'<article data-trial="{b["trial"]}" data-key="{re.escape(key)}">.*?</article>',html,re.S);assert m
 changed=m.group().replace('<code>'+b['substitution']+'</code>','<code>'+b['result'].split()[0]+'</code>');reject('same result but lost operands '+key,html[:m.start()]+changed+html[m.end():])
(p/'report-mutation-checks.json').write_text(json.dumps({'rejectedCorruptions':len(checks),'checks':checks},indent=2)+'\n');print('PASS',len(checks),'corruptions rejected')
