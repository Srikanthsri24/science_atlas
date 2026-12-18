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
p=Path('reports/chemistry-redesign/CL-0163')
for name in ['production','legacy']:
 n=json.loads((p/(name+'-notebook.json')).read_text());h=Parser();h.feed((p/(name+'-practical.html')).read_text());cells=[c for t in n['tables']for row in t['rows']for c in row];workings=[w['working']for trial in n['workings']for w in trial];assert h.cells==cells;assert h.workings==workings;(p/(name+'-report-dom-audit.json')).write_text(json.dumps({'cells':len(cells),'workings':len(workings),'actualDownloadedHTMLVersusActualUI':'exact'},indent=2)+'\n');print(name,len(cells),len(workings),'exact')
