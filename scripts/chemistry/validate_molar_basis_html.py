"""Audit the actual browser-downloaded standalone practical against independent arithmetic."""
import json,sys
from html.parser import HTMLParser
from validate_molar_basis_records import audit,close

class Practical(HTMLParser):
 def __init__(self):
  super().__init__();self.tables=[];self.table=None;self.row=None;self.cell=None;self.tag='';self.parts=[];self.article=None;self.workings=[];self.script=False;self.payload='';self.headings=[]
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='table':self.table={'headers':[],'rows':[],'title':'Exported table'}
  if tag=='tr':self.row=[]
  if tag in ['td','th']:self.cell=(tag,a.get('data-value'));self.parts=[]
  if tag=='article':self.article={}
  if tag in ['h4','code'] and self.article is not None:self.tag=tag;self.parts=[];self.result=a.get('data-result')
  if tag=='script' and a.get('id')=='molar-basis-record-inputs':self.script=True
 def handle_data(self,data):
  if self.script:self.payload+=data
  elif self.cell is not None or self.tag:self.parts.append(data)
 def handle_endtag(self,tag):
  if tag in ['td','th'] and self.cell is not None:
   kind,value=self.cell;text=''.join(self.parts);self.row.append(float(value) if value is not None else text);self.cell=None;self.parts=[]
  if tag=='tr' and self.row is not None:
   if not self.table['headers']:self.table['headers']=self.row
   else:self.table['rows'].append(self.row)
   self.row=None
  if tag=='table':self.tables.append(self.table);self.table=None
  if tag=='h4' and self.article is not None:
   self.article['group'],self.article['key']=''.join(self.parts).split(': ',1);self.tag='';self.parts=[]
  if tag=='code' and self.article is not None:
   self.article.update(result=None if self.result=='Undefined' else float(self.result),formula='Exported formula',substitution=''.join(self.parts),unit='Exported unit');self.tag='';self.parts=[]
  if tag=='article':self.workings.append(self.article);self.article=None
  if tag=='script':self.script=False

p=Practical();p.feed(open(sys.argv[1]).read());record=json.loads(p.payload);assert record['version']==1 and len(p.tables)==4
assert all(len(t['rows'])==len(record['trials'])for t in p.tables)
offset=0;checked=0
for i,t in enumerate(record['trials']):
 tables=[]
 for table in p.tables:
  row=table['rows'][i][:];close(row[0],i+1,'Trial index');row[0]=1
  tables.append(dict(title=table['title'],headers=table['headers'],rows=[row]))
 settings=tables[0]['rows'][0]
 assert settings[-1]==t['note']
 close(settings[8],t['guideSeconds'] if t['guideSeconds'] is not None else 'Manual','Guide provenance')
 close(settings[9],t['sequenceSeconds'] if t['sequenceSeconds'] is not None else 'Manual','Selected provenance')
 if t['guideSeconds'] is not None:close(t['seconds'],t['guideSeconds']*200/180,'Guide physical time')
 if t['sequenceSeconds'] is not None:close(t['seconds'],t['sequenceSeconds']*200/120,'Selected physical time')
 settings[8:11]=['Manual','Manual','Reference case']
 # Each trial starts with the correct formula contributions; collect through target residual.
 end=next(j+1 for j in range(offset,len(p.workings))if p.workings[j]['key']=='Nearest-grid target residual')
 checked+=audit(dict(inputs=t,workings=p.workings[offset:end],tables=tables));offset=end
assert offset==len(p.workings)
print(f'Passed actual standalone exam report: {len(record["trials"])} trials / {len(p.workings)} worked blocks / {checked} independent worked results and table cells; provenance and notes preserved')
