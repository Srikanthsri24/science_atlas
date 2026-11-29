"""Independent80-digit species/atom accounting and ideal-gas reference."""
import json,sys
from decimal import Decimal as D,getcontext
getcontext().prec=80
ATOMS={'Na':D('22.98976928'),'H':D('1.008'),'C':D('12.011'),'O':D('15.999'),'Cl':D('35.45')}
SPECIES={'bicarbonate':{'Na':1,'H':1,'C':1,'O':3},'acid':{'H':1,'Cl':1},'salt':{'Na':1,'Cl':1},'water':{'H':2,'O':1},'co2':{'C':1,'O':2}}
M={k:sum(ATOMS[a]*n for a,n in v.items())for k,v in SPECIES.items()}
R=D('6.02214076e23')*D('1.380649e-23')
def reference(raw):
 q={k:D(str(v))for k,v in raw.items()};t=q['seconds'];clip=lambda x:max(D(0),min(D(1),x));released=clip((t-12)/q['transferSeconds']);arrived=clip((t-D('12.5'))/q['transferSeconds']);B=q['bicarbonateG']/M['bicarbonate'];H=q['acidM']*q['acidMl']/1000;xi=min(B*arrived,H);maximum=min(B,H);cup=B*(1-released);flight=B*(released-arrived);unreacted=B*arrived-xi;remainingB=cup+flight+unreacted;remainingH=H-xi;water=(q['acidMl']-H*M['acid'])/M['water'];species={'bicarbonate':remainingB,'acid':remainingH,'water':water+xi,'salt':xi,'co2':xi}
 for atom in ATOMS:
  initial=B*SPECIES['bicarbonate'].get(atom,0)+H*SPECIES['acid'].get(atom,0)+water*SPECIES['water'].get(atom,0)
  final=sum(n*SPECIES[k].get(atom,0)for k,n in species.items());assert abs(initial-final)<D('1e-70')
 condensed=sum(n*M[k]for k,n in species.items()if k!='co2');air=D('101.325')*(q['gasVolumeMl']/1000)/(R*q['temperatureK']);airG=air*D('28.97');gasG=airG+xi*M['co2'];initialReaction=q['acidMl']+q['bicarbonateG'];initialGross=125+airG+initialReaction;currentGross=125+condensed+gasG;p=xi*R*q['temperatureK']/(q['gasVolumeMl']/1000);done=arrived==1
 limiting='Both reactants absent'if B==0 and H==0 else'Bicarbonate absent'if B==0 else'Acid absent'if H==0 else'Stoichiometric pair'if B==H else'Bicarbonate limiting'if B<H else'Acid limiting'
 phase='Weigh the complete sealed apparatus'
 if t>=8 and t<12:phase='Tip the internal reagent cup'
 elif t>=12 and not done:phase='Empty bicarbonate reference'if B==0 else'Transfer without acid reaction'if H==0 else'Continue transfer after acid is used up'if xi>=H else'Deliver bicarbonate inside the sealed boundary'
 elif done:phase='Compare final phase inventories and total mass'
 return dict(released=released,arrived=arrived,bicarbonateMol=B,acidMol=H,arrivedMol=B*arrived,extentMol=xi,maximumExtentMol=maximum,cupG=cup*M['bicarbonate'],inFlightG=flight*M['bicarbonate'],arrivedUnreactedG=unreacted*M['bicarbonate'],bicarbonateRemainingG=remainingB*M['bicarbonate'],acidInitialG=H*M['acid'],acidRemainingG=remainingH*M['acid'],initialSolutionG=q['acidMl'],carrierWaterG=water*M['water'],saltG=xi*M['salt'],formedWaterG=xi*M['water'],co2G=xi*M['co2'],condensedG=condensed,initialCarrierMol=air,carrierGasG=airG,gasG=gasG,initialReactionG=initialReaction,initialGrossG=initialGross,currentGrossG=currentGross,netCurrentG=condensed+xi*M['co2'],co2PressureKPa=p,totalPressureKPa=D('101.325')+p,gasMol=air+xi,arrivalComplete=done,limiting=limiting,phase=phase,massResidualG=D(0),reactionMassResidualG=D(0),bicarbonateResidualG=D(0),acidResidualG=D(0),convertedFraction=xi/B if B else None,durationSeconds=D('24.5')+q['transferSeconds'])
def compare(actual,want,key):
 if want is None or isinstance(want,(str,bool)):assert actual==want,(key,actual,want);return
 a=D(str(actual));assert a.is_finite();floor=D('3e-13')if key.endswith('G')else D('2e-18');assert abs(a-want)<=max(floor,abs(want)*D('5e-11')),(key,a,want)
def verify(rows):
 n=0
 for row in rows:
  for k,v in reference(row['inputs']).items():compare(row['state'][k],v,k);n+=1
 return n
if __name__=='__main__':
 rows=json.load(open(sys.argv[1]));print(f'Passed {len(rows)} cases / {verify(rows)} independent numerical quantities; all five elemental mole balances checked')
