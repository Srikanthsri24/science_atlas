"""Independent report parser, covariance budget, tables, units and substituted arithmetic."""
from html.parser import HTMLParser
import json,sys
from validate_regular_solid import reference,close,D
from validate_precipitation_mass_report import expr
class Report(HTMLParser):
 def __init__(self,text):
  super().__init__();self.tables=[];self.row=None;self.cell=None;self.articles=[];self.article=None;self.capture=None;self.payload='';self.script=False;self.scripts=0;self.feed(text)
 def handle_starttag(self,tag,attrs):
  if tag=='table':self.tables.append([])
  if tag=='tr':self.row=[]
  if tag in ('td','th'):self.cell=''
  if tag=='article':self.article={}
  if self.article is not None and tag in ('h4','p','code'):self.capture=tag;self.article[tag]=''
  if tag=='script':
   self.scripts+=1;assert dict(attrs)=={'type':'application/json','id':'regular-solid-record-inputs'};self.script=True
 def handle_endtag(self,tag):
  if tag in ('td','th'):self.row.append(self.cell);self.cell=None
  if tag=='tr':self.tables[-1].append(self.row);self.row=None
  if tag=='article':self.articles.append(self.article);self.article=None
  if tag==self.capture:self.capture=None
  if tag=='script':self.script=False
 def handle_data(self,text):
  if self.cell is not None:self.cell+=text
  if self.article is not None and self.capture:self.article[self.capture]+=text
  if self.script:self.payload+=text
def verify(text):
 for h in ['Aim and apparatus','Prediction and plan','Procedure and precautions','Observations','Formula substitution and calculations','Result and conclusion','Assumptions and limitations']:assert f'<h2>{h}</h2>'in text
 doc=Report(text);r=json.loads(doc.payload);trials=r['trials'];assert doc.scripts==1 and 0<len(trials)<=30
 assert len(doc.tables)==3 and [len(t)for t in doc.tables]==[len(trials)+1,len(trials)+1,6*len(trials)+1]
 assert [len(t[0])for t in doc.tables]==[18,11,4];assert len(doc.articles)==26*len(trials)
 assert doc.tables[0][0][4]=='Displayed L / mm' and doc.tables[1][0][7]=='uc / g cm⁻³' and doc.tables[2][0][2]=='Variance contribution / g² cm⁻⁶'
 for i,q in enumerate(trials):
  keys=['lengthMm','widthMm','heightMm','zeroMm','zeroStandardMm','lengthStepMm','loadedG','emptyG','massStepG','massCalibrationG'];assert set(q)==set(keys+['guideSeconds','note']);assert isinstance(q['note'],str)and len(q['note'])<=4000
  for k,lo,hi in [('lengthMm',10,80),('widthMm',10,80),('heightMm',10,80),('zeroMm',-.5,.5),('zeroStandardMm',0,.1),('loadedG',10,2000),('emptyG',-2,2),('massCalibrationG',0,.1)]:assert type(q[k])in(int,float)and lo<=q[k]<=hi
  assert q['lengthStepMm']in [.01,.1,1]and q['massStepG']in [.001,.01,.1,1]
  assert q['guideSeconds']is None or type(q['guideSeconds'])in(int,float)and 0<=q['guideSeconds']<=180
  s=reference({k:q[k]for k in keys});prep=doc.tables[0][i+1];assert len(prep)==18 and prep[0]==str(i+1)and prep[-1]==q['note'];assert prep[-2]==('Manual'if q['guideSeconds']is None else str(q['guideSeconds']))
  vals=[D(str(q[k]))for k in keys[:3]]+s['indications']+[D(str(q[k]))for k in ['zeroMm','zeroStandardMm','lengthStepMm','loadedG','emptyG']]+[s['loadedIndicationG'],s['emptyIndicationG'],D(str(q['massStepG'])),D(str(q['massCalibrationG']))]
  for a,b in zip(prep[1:16],vals):close(a,b,'preparation')
  result=doc.tables[1][i+1];assert len(result)==11and result[0]==str(i+1)
  for a,b in zip(result[1:],s['dimensions']+[s[k]for k in ['massG','volumeCm3','densityGcm3','standardDensity','coverageFactor','expandedDensity','densityKgm3']]):close(a,b,'result')
  names=['Loaded and empty display rounding','Mass calibration standard uncertainty','Length display rounding','Width display rounding','Height display rounding','Shared length zero correction']
  for j,name in enumerate(names):
   row=doc.tables[2][6*i+j+1];assert len(row)==4and row[:2]==[str(i+1),name];close(row[2],s['contributionVariances'][j],name);close(row[3],s['contributionFractions'][j],name)
  values=s['dimensions']+[s[k]for k in ['massG','volumeCm3','densityGcm3','densityKgm3','lengthVariance','zeroVariance','massQuantVariance','massVariance','massSensitivity']]+s['dimensionSensitivities']+[s['zeroSensitivity']]+s['contributionVariances']+[s[k]for k in ['variance','standardDensity','expandedDensity','relativeStandard']]
  units=['mm']*3+['g','cm³','g cm⁻³','kg m⁻³','mm²','mm²','g²','g²','cm⁻³']+['g cm⁻³ mm⁻¹']*4+['g² cm⁻⁶']*7+['g cm⁻³','g cm⁻³','1'];assert len(values)==len(units)==26
  for j,(value,unit)in enumerate(zip(values,units)):
   article=doc.articles[26*i+j];assert article['h4']and article['p'];sub,out=article['code'].split(' = ');number,actualunit=out.split(' ',1);assert actualunit==unit;close(number,value,'worked result');close(expr(sub),value,'substitution')
 return len(trials),len(doc.articles)
if __name__=='__main__':
 n,w=verify(open(sys.argv[1]).read());print(f'Passed {n} observations / {w} independently reconstructed covariance, substitution and unit workings')
