"""Independent Decimal atom/extent/enthalpy oracle; no application imports."""
import json,sys
from decimal import Decimal, getcontext
getcontext().prec=70
D=lambda x:Decimal(str(x))
def check(document):
    fields=0
    for case in document['cases']:
        q=case['input']; out=case['output']
        ratio,hc={'complete':(D(2),D('-393.51')),'carbon-monoxide':(D('1.5'),D('-110.53')),'solid-carbon':(D(1),D(0))}[q['channel']]
        f,o,c=D(q['fuelMmol'])/1000,D(q['oxygenMmol'])/1000,D(q['conversion'])
        assert 0<=f<=D('.002') and 0<=o<=D('.004') and 0<=c<=1
        cap=min(f,o/ratio);extent=cap*c;leftf=f-extent;lefto=o-ratio*extent
        co2=extent if q['channel']=='complete' else D(0)
        co=extent if q['channel']=='carbon-monoxide' else D(0)
        carbon=extent if q['channel']=='solid-carbon' else D(0)
        water=2*extent;h=hc+2*D('-241.826')-D('-74.87')
        expected=dict(fuelMol=f,oxygenMol=o,capacityMol=cap,extentMol=extent,oxygenUsedMol=ratio*extent,fuelRemainingMol=leftf,oxygenRemainingMol=lefto,co2Mol=co2,coMol=co,graphiteMol=carbon,waterGasMol=water,deltaHKJmol=h,releasedJ=-h*1000*extent,carbonBeforeMol=f,carbonAfterMol=leftf+co2+co+carbon,hydrogenBeforeMol=4*f,hydrogenAfterMol=4*leftf+2*water,oxygenBeforeMol=2*o,oxygenAfterMol=2*lefto+2*co2+co+water)
        for key,ref in expected.items():
            got=D(out[key]);assert got.is_finite(),key
            # Exact zeros in physical accounts must remain zero; positive tiny
            # stocks cannot pass with a large absolute tolerance.
            tolerance=abs(ref)*D('3e-12')
            assert abs(got-ref)<=tolerance,(q,key,got,ref)
            fields+=1
    return len(document['cases']),fields
if __name__=='__main__':
    cases,fields=check(json.load(open(sys.argv[1])))
    print(f'Passed {cases} cases / {fields} independent Decimal fields')
