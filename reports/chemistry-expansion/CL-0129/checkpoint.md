# CL-0129 checkpoint

In progress; not reviewed or counted complete.

Implemented fuelCalorimetry.ts and six initial tests, all passed. Finite liquid fuel consumed at prescribed0.002g/s; well-mixed water+can node, captured/escaped chemical reference heat, analytic heating/cooling and exact exhaustion, stable small-loss kernel, separate water/can/loss accounts and undefined per-gram observation when nothing burns.

Selected central combustion references: Chao/Rossini1965 entries from retrieved NIST pages, methanol−725.7kJ/mol/M32.0419 and ethanol−1367.6kJ/mol/M46.0684. Liquid-water standard-reference basis, with effective uncaptured energy including exhaust/phase energy. No condensation-water measurement, real efficiency/kinetics/flame temperature calibration or propagated measurement uncertainty. Primary convention and specific-heat documentation still being consolidated; SOURCES.md historical planning notes need updating once verified.

Water Cp4.18J/g/K is an approximate teaching constant; water50–250g, can20–80J/K, fuel0–.4g, capture.1–.6, loss0–2W/K, time0–240s, ambient20°C. Corner tests stay below boiling; phase change not modeled. Reconstruction uses known model capture/loss parameters, not ordinary thermometer data alone.

Next: verify remaining source conventions, independently validate numerical energy model, build topic-specific original burner/copper-can/thermometer/balance geometry and180s guide, notebook/observations/substitutions/exam export, 2D/3D/native/responsive runtime review. No route/card completion claim yet.

Apparatus geometry and180s guide implemented: one burner moves between a balance and heating stand; before weighing requires t0 and after weighing requires exhausted fuel. Copper-coloured can, mass-based water height, submerged thermometer bulb,20–60°C column, stirrer, flame and heat markers specified. Guide contains two90s investigations (methanol thenethanol), each before/heat/cool/after stages. Nine initial core/geometry tests passed. Independent80digitDecimal1258grid/seeded cases/38998fields passed;16 numerical corruptions rejected. No rendered viewer/controller/record yet.

## Completed internal review

Dedicated2D/3D calorimeter/controller/notebook and32workings implemented. Actual180s guides both completed. Nativecanpick/orbit/wheel/reset, keyboardSVGinspection, labels/cutaway/markers, manualheat10.2to58.7s, guided120sto147smanualcoolingcontinuation, exact100sexhaustion,240slimit, freshparameterresets, zerofuel,maxwater/can/loss and51.11°Cwarmcorner passed.20observations/640workings finalbrowserexport independentlypassed,21rows pertable persisted withplan/conclusion/literalHTMLnote.96responsivecases passed;sixviewports,bothmodes/formats/normal+theatre. Finalphone darkchecked;restoredlight/defaultviewport. Classback/search/previewreturned. FinalCua phase closed; live tab left Theatre3Dguide130paused.

Full3717/3717regression, focused14/14, whole-project TS38404 andVite48196terminal0. Finalrecordtext clarifies fixedstandardenthalpy without changing calculations. Review.json freezes24sourcehashes and28evidencehashes. Catalogue/progress129ready,130inprogress; lastpublished125,nextpush150. Reviewedcataloguebuild81166 started separately; verify its terminal output and source/public/dist equality. Goal remainsactive for all270.

Reviewed-catalogue build81166 finished terminal0. Source/public/dist bytes verified identical:129ready, CL0130in_progress. No live gate processes remain for129.
