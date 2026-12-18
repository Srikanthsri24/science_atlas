from html.parser import HTMLParser
from pathlib import Path
import json
class Parser(HTMLParser):
 def __init__(self):super().__init__();self.cells=[];self.workings=[];self.tag=None;self.buffer=''
 def handle_starttag(self,t,a):
  if t in ['td','code']:self.tag=t;self.buffer=''
 def handle_data(self,d):
  if self.tag:self.buffer+=d
 def handle_endtag(self,t):
  if t==self.tag:(self.cells if t=='td' else self.workings).append(self.buffer);self.tag=None
p=Path('reports/chemistry-redesign/CL-0172')
for name in ['production','legacy','legacy-single']:
 h=Parser();h.feed((p/(name+'-practical.html')).read_text());t=json.loads((p/(name+'-tables-dom.json')).read_text());w=json.loads((p/(name+'-workings-dom.json')).read_text());assert h.cells==[c for table in t for row in table['rows'] for c in row];assert h.workings==[v['code'] for q in w for v in q['work']];out={'actualDownloadedHTMLVersusActualUI':'exact','cells':len(h.cells),'workings':len(h.workings)};(p/(name+'-report-dom-audit.json')).write_text(json.dumps(out,indent=2));print(name,out)
