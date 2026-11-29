from pathlib import Path
import hashlib,json,shutil,subprocess
p=Path('reports/chemistry-expansion/CL-0127')
layouts=json.loads((p/'initial-layouts.json').read_text())
assert len(layouts)==120
for v in layouts:
    assert not v['overflow'] and v['display']['h']>0 and not v['textOutside']
    expected=16/9 if v['format']=='landscape' else 9/16
    assert abs(v['display']['w']/v['display']['h']-expected)<.005
for name,items in [('initial-layouts',layouts[:48]),('refined-manual-layouts',layouts[48:72]),('maximum-stock-layouts',layouts[72:])]:
    (p/(name+'.json')).write_text(json.dumps(items,indent=2)+'\n')
if (p/'2d-guide-lit.png').exists():
    (p/'2d-guide-lit.png').rename(p/'2d-guide-fuel-cut.png')
shutil.copyfile('/Users/macbookpro/Downloads/CL-0127-combustion-triangle-practical (3).html',p/'browser-practical.html')
browser={'status':'passed','observations':19,'workedBlocks':1934,'intervalRows':180,
    'validator':'scripts/chemistry/validate_combustion_triangle_report.py',
    'persistence':'16notes/plan/conclusion/literalHTMLnote survived reload; tables17/17/17/156rows before3additionalprovenancesnapshots.',
    'controls':'Manualcontinuationpreservedguided150sexposure; reheatingraisedigniterinput60to70J,subsequentigniterremovalkept70Jwhileburning. Native3Dfuelvalve,coolinginspection,SVGkeyboardfuelvalve,absenceoffuel/oxygen,eachaccesscut,coolingquench,finitefuel/oxygenexhaustion,32controllimitand600slimit checked. Afterboundaryfixstepping120to125to240to360to480to600worked;at600AdvanceandRunbothdisabledwithclearfeedback.',
    'navigation':'Class8backlink/searchCL0127/workingpreviewreturnpassed.'}
(p/'browser-report-validation.json').write_text(json.dumps(browser,indent=2)+'\n')
prior=json.loads(Path('reports/chemistry-expansion/CL-0125/review.json').read_text())
files=[f for f in prior['sourceHashes'] if f.startswith('scripts/chemistry/validate_') or any(v in f for v in ['LabPresentation','ScienceBenchPrimitives','ViewerBoundary','useClock','orthographicFraming','fibreAbsorption.css','evaporationArea.css','evaporationAir.css'])]
for pattern in ['src/lib/chemistry/combustionTriangle*.ts','src/components/chemistry/CombustionTriangle*.tsx','src/components/chemistry/combustionTriangle.css','tests/chemistry-combustion-triangle*.test.mjs','scripts/chemistry/*combustion_triangle*.*']:
    files.extend(str(f)for f in Path('.').glob(pattern))
r={'labId':'CL-0127','reviewedOn':'2026-11-28','status':'passed_internal_functional_review','animationSeconds':180,
    'checks':{
        'model':'Independent80digitDecimal2958cases/152532fields passed;16corecorruptions rejected.33reportfixtureobservations/1938workings/135eventrows and19reportcorruptions passed.20core/geometry/record tests plus2navigation passed after manual-boundary fix. Full3695regression passed before refinement; post-boundary-fix3696regression0fail. TS5750/refined96237/final42844/boundary2357terminal0; builds80022/19813terminal0 beforeboundaryfix; reviewedcataloguebuild follows.',
        'twoD':'Original finite demand reservoirs,normalizedmmolgauges,qualitativegasdots,clickableaccessvalves,connectedfeedlines,computedwarmnode/energygauge/threshold,igniterandcoolingelement. Fullactual180secondguide completed150sreferencehistory; fuelcutat70.6s stoppedreactionwhilenode7.9113Jremainedwarm; reheatat97.3s yieldedcomputedflameoutline/movingflowmarkers. Defaultguideendpointpositive5.04291e-9Jcoolingtail,reactantsremaining. SVGkeyboardfuelgateinteractionpassed.',
        'threeD':'Original transparent reservoirs/caps,metallicburner/valves/igniter/coolingfins,nodeglowandreferenceenergygauge. Fullactual180secondguidecompleted;at52.6sig0Wwhilecomputedreaction8.0229Wcontinued. Refinedflametoindexed48segmentmeshwithsofttransparency/emissivecolourshader; subsequentmanualanimationphysical165to247.5378s remainedenabledatigniter0Wwithpreservedhistory. Nativeorbit/wheel/resetvisuallyverified,nativefuelvalvechangedaccessandflamestate,coolingelementclickupdatedinspection;glass/labels/flowmarkertoggleschecked.',
        'responsive':'48initial+24refinedmanual+48finalmaximum-stocklayoutcases acrosssixviewports390x844through1920x1080/bothformats/bothmodes/normal+theatre. Allpositiveframes,nohorizontalpageoverflow,noSVGtextoutside;aspecterror<.005. Initialcasesprecededshader/readoutstrip;finalmaxcasesfollowed. Darkphoneportraitcheckedbefore/afterreadoutstripimprovement. Finalgauge-spacingandmanual-limitfeedbackchangesdidnotchangeviewerbounds. Restoredlight/defaultviewport.',
        'practicalRecord':'Actual19observations/1934workings/180eventrowsindependentlypassed.16observations+plan/conclusion/literalHTMLnote persisted throughreload,then3guide69/169.9/170provenancesnapshots added. Fourtablesrecordpreparation/history,material/C-H-Oaccounts,thermal/energyaccountsandexplicitdurationanalyticalevents.26summary+8perintervalsubstitutions. Tested32controllimit,foundandfixed120sAdvancebuttonno-op;actual120to125to240to360to480to600anddisabledruncontrols/limitmessagepassed. Classback/search/previewpassed.'},
    'reviewScope':'Internal functional/numerical review only; not independent human expert, official curriculum/board mapping, physical-device/touch/FPS/printer certification, real methane flame/autoignition/CFD or fire-suppression calibration. Selected complete CH4+2O2→CO2+2H2O(g) channel with finite demand-metered stocks, prescribedhotstaterate,illustrativelinearthermalnode/threshold/retention/coolingandstandard298.15Kgas-waterreactionreference802292J/mol. NodeKisnotflametemperature;notCO/soot/NOx/equilibrium/radiation,hot-productsensibleenthalpy,unburnedfeedleak/hold-uporclosed-vesselpressureprediction. Flow/gas/flame/glowvisualsareexplanatory. Bothfullguidesprecededfinalshader/readoutstriprefinement;>82.5smanualsustainedplaybackand48maxlayouts/nativechecksfollowed.32controlUIlimitwascheckedbeforeboundaryfix;budgetunitcoverageand600sUIchecksafterfix. ScientificsourcequalificationsinSOURCES.md.',
    'sourceHashes':{f:hashlib.sha256(Path(f).read_bytes()).hexdigest()for f in sorted(set(files))}}
(p/'review.json').write_text(json.dumps(r,indent=2)+'\n')
f=Path('data/chemistry-labs.json');data=json.loads(f.read_text())
lab=next(l for l in data['labs']if l['id']=='CL-0127')
lab.update(status='ready',review={k:'passed'for k in lab['review']},reviewEvidence=str(p/'review.json'),reviewedOn='2026-11-28',implementationVersion=1)
f.write_text(json.dumps(data,indent=2)+'\n')
m=json.loads(Path('reports/chemistry-expansion/publishing/pre-existing-index.json').read_text())
idx={a.split('\t',1)[1]:a.split()[1]for a in subprocess.check_output(['git','ls-files','--stage'],text=True).splitlines()}
assert all(idx.get(k)==v for k,v in m['blobs'].items())
print('Frozen127review',len(r['sourceHashes']),'hashes;146originalstagedblobs preserved')
