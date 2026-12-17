# CL-0129 · Finite fuel calorimeter

Audit in progress, not verified. Six original sources read fully and hashed unchanged. Original2D/3D/full-theatre captures and complete notebook DOM retained.20original observations and22writing fields must migrate exactly.

The canonical model is already scientifically stronger than the original presentation: finite methanol/ethanol fuel, prescribed0.002g/s burning, explicit captured fraction, uncaptured reference energy, homogeneous water/can capacity and analytic Newton-style loss during heating and after exhaustion. Retain the fixed4.18J/(gK),20°Cambient, standard liquid-fuel/liquid-water gross references and all32original calculations/four tables. Do not silently substitute gas-water enthalpies fromCL128. Per-gram estimates are undefined before any fuel is burned; reconstruction requires known capture/loss assumptions and is not a measured heating value.

Protocol: before weighing only at time0 with an unlit burner; heat with the balance empty; exhausted-burner weighing only when finite fuel is gone. Mid-heating mass is a calculated account, not a live balance reading. Preserve original guide180s(two fresh90s fuel references), station/time provenance and validity guards. A manual120s display sweep will cover240physical reference seconds, explicitly labelled; the guide retains its original clock mapping.

Upgrade apparatus framing and actual water/can/burner/balance/thermometer inspections; preserve cutaway, flame, stirring, temperature-column and incoming heat motion and add meaningful outgoing loss signs. Use acquired-only temperature trace including exhaustion, separate energy accounts and counterfactual equal-preparation fuel comparison labelled as model predictions. Keep all existing notebook writing, original report serializer and saved-trial calculation selection. No CFD, actual instrument resolution, thermometer lag, evaporation, boiling, real burner kinetics or measured apparatus calibration claim.

## Internal scientific-reference cross-check · 17 December 2026

NIST Chemistry WebBook SRD 69 independently lists the selected liquid-fuel combustion entries: methanol −725.7 kJ/mol and ethanol −1367.6 kJ/mol (Chao and Rossini, 1965 entries). These agree with the preserved model constants. Primary records: https://webbook.nist.gov/cgi/cbook.cgi?ID=C67561&Mask=6 and https://webbook.nist.gov/cgi/cbook.cgi?ID=C64175&Mask=FFFFFF . References remain in engineering audit material, not a learner-facing external-sources panel.

The analytic energy account was checked over both fuels and all supported parameter corners. For burning input power P=ηre and combined heat capacity C, dE/dt=P−(G/C)E; after exhaustion P=0. The implemented stable expm1 kernel matches this balance and separates heat lost during burning from post-burn cooling. Reconstruction uses the prescribed capture/loss model and cannot certify a real fuel heating value.

Production notebook validation: 28 actual UI-recorded trials, 1,008 exact table cells, 896 exact saved workings, 30 exact writing fields and byte-exact original report serialization. InnerText paragraph line breaks normalized only; scientific text/numbers exact across Chrome and Node for these cases. Reload retained the complete notebook exactly. Original legacy notebook migration independently retained 720 cells and 22 writing fields exactly.
