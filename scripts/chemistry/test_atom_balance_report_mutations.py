import json,re
from pathlib import Path
from validate_atom_balance_report import validate,Report
p=Path('reports/chemistry-expansion/CL-0126');html=(p/'report-fixture.html').read_text();parsed=Report();parsed.feed(html);checks=[]
def reject(name,changed):
 assert changed!=html
 try:validate(changed)
 except(AssertionError,TypeError,ValueError,KeyError,ZeroDivisionError):checks.append(name)
 else:raise AssertionError('Accepted '+name)
def replace(name,old,new):
 assert old in html,name
 reject(name,html.replace(old,new,1))
replace('atom units changed','<th>Reactant atom count</th>','<th>Reactant mass (g)</th>')
replace('unavailable reduction fabricated','<p class="result">Unavailable</p>','<p class="result">1 1</p>')
replace('hydrogen subscript changed','HL = 2 × a','HL = 3 × a')
replace('guide time forged','"guideSeconds":164.9','"guideSeconds":165')
replace('correspondence element changed','<td>H</td>','<td>O</td>')
replace('correspondence atom changed','<td>water-0-1</td>','<td>water-0-0</td>')
replace('empty equation falsely balanced','Manual · Empty equality is not a chemical equation','Manual · Balanced smallest whole-number ratio')
for key in ['leftH','rightO','differenceH','totalL','matchedO','unmatchedL','divisor','primitive:hydrogen']:
 b=next(b for b in parsed.blocks if b['key']==key and b['result']!='Unavailable');m=re.search(rf'<article data-trial="{b["trial"]}" data-key="{re.escape(key)}">.*?</article>',html,re.S);assert m
 changed=re.sub(r'<p class="result">[^<]+</p>','<p class="result">999 atoms</p>',m.group());reject('wrong '+key+' result',html[:m.start()]+changed+html[m.end():])
b=next(b for b in parsed.blocks if b['key']=='leftH');m=re.search(rf'<article data-trial="{b["trial"]}" data-key="leftH">.*?</article>',html,re.S);assert m
changed=m.group().replace('<code>'+b['substitution']+'</code>','<code>'+b['result'].split()[0]+'</code>');reject('same answer but missing coefficient operands',html[:m.start()]+changed+html[m.end():])
(p/'report-mutation-checks.json').write_text(json.dumps({'rejectedCorruptions':len(checks),'checks':checks},indent=2)+'\n');print('PASS',len(checks),'corruptions rejected')
