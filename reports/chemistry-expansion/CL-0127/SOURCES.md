# Development references — CL-0127

Retrieved full primary pages2026-11-28; original app text/assets only, no student-facing external referrals.

- NASA Glenn, The Process of Combustion: https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/combustion/ . Supports fuel/oxidizer/heat requirements, heat release and heat feedback sustaining combustion after initial ignition, and controlling combustion through fuel/oxidizer/heat conditions. Facts inform original explanations; this page does not validate a numerical burner model or chosen coefficients.
- NIST OSAClexicon, FireTriangle: https://www.nist.gov/glossary-term/23931 . Describes the conceptual fuel/oxidizer/ignition triangle and chain reaction. It cites NFPA921:2017; the linked NFPAstandard itself has not been read, and this is not a claim of current code compliance or firefighting certification.

OfficialClass8board/yearmapping remains pending. Numerical fuel, stoichiometric/thermal data and reference-model validity still require verification. No real experiment, suppression prescription or measured flame output has been implemented.

## Selected thermochemical reference

Full NISTWebBook gas-thermochemistry pages retrieved2026-11-28: methane https://webbook.nist.gov/cgi/cbook.cgi?ID=C74828&Units=SI&Mask=1 ; carbon dioxide https://webbook.nist.gov/cgi/cbook.cgi?ID=C124389&Units=SI&Mask=1 ; water https://webbook.nist.gov/cgi/cbook.cgi?Name=water&cTG=on . Selected formation enthalpies are−74.87,−393.51,−241.826kJ/mol respectively, using the identified publisher review entries. Earlier CASwaterURL failed; name-based publisherpage fullyretrieved.

ForCH4+2O2→CO2+2H2O(g), selectedreferenceΔH=[−393.51+2(−241.826)]−[−74.87+2(0)]=−802.292kJ/mol at298.15K. This is gas-water reference heat, not the approximately890kJ/mol liquid-water convention. No experimentaluncertainty/calibrated precision claim. Gas sensible-enthalpy/actualflame-equilibrium correction not modeled.

Illustrativeengineeringparameters—not measured methane data: C=.02J/K, reference thermal threshold rise200K, passive conductance.002W/K, heatretentionfraction.1, prescribedhotstateextent rate.00001mol/s. Variableigniterpower0–2W and additionalcoolingconductance0–.02W/K drive a stated linear thermal node. The threshold is not actual methaneautoignition. Demand-metered access valves debit only reacting material; no leaking unburned gas or linehold-up. Reaction products use only the stated complete channel; no assurance of absence of CO/soot in real oxygen-starved combustion.
