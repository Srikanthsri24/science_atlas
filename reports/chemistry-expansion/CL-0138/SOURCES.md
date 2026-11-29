# Private CL-0138 science provenance

Read 2026-11-28. External references remain outside the student interface. Original prose and procedural apparatus only; no textbook passages or illustrations copied. Class 8 is an editorial learning path, not a verified official board heading.

- OpenStax Chemistry 2e §1.2, https://openstax.org/books/chemistry-2e/pages/1-2-phases-and-classification-of-matter : primary authored treatment of mass, weight and conservation through physical/chemical changes. Supports separating a balance's mass reading from reference gravitational force and retaining all matter in a complete-system account. Does not calibrate this apparatus.
- OpenStax Chemistry 2e §15.1, https://openstax.org/books/chemistry-2e/pages/15-1-precipitation-and-dissolution : read precipitation/dissolution, dilution and Q versus Ksp, including its AgCl example. Supports the reused finite-ion equilibrium structure. Its example uses 1.6e-10; this lab retains CL-0102's explicitly selected UBC reference 1.8e-10 instead of mixing tables.
- UBC Chemistry courseware, https://groups.chem.ubc.ca/courseware/pH/kspdata.html : full 40-line table rechecked; AgCl Ksp 1.8e-10 at 25°C. Used as a chosen ideal concentration reference, not measured new performance.
- NIST material composition entry, https://physics.nist.gov/cgi-bin/Star/compos.pl?matno=247 : full 18-line entry rechecked; nominal AgCl true-material density 5.56 g/cm³. Not bulk sediment density or thermal expansion data.

## Reused concept and new investigation

Import the frozen `saltPrecipitation.ts` concept model without modifying CL-0102. It accounts for finite stock deliveries, aqueous ions, solvent and AgCl material. CL-0138 adds an explicit weighed-system boundary and apparatus tare, showing why the receiver mass can rise during incoming transfer while the complete prepared system retains its total mass. No open-container gas-loss story is invented for this nongas reaction.

Rounded reference components (g/mol): Ag 107.868, Cl 35.450, Na 22.990, nitrate group 62.004. Thus AgNO3 169.872, NaCl 58.440 and AgCl 143.318. Retain these internally consistent existing constants. Nominal initial solution density is 1 g/mL; solvent mass excludes dissolved solute mass. Receiver nominal mixture volume is additive, with true solid volume subtracted from its aqueous portion. This is a declared volumetric family, not measured partial molar volumes.

## Limits requiring visible explanation

Ideal uncomplexed Ag+, Cl−, Na+, nitrate and AgCl at selected 25°C. Activities, ion pairing, silver chloride complexes, photochemistry, colloidal optics, nucleation/growth kinetics, evaporation, spills and gas exchange are excluded. Presentation seconds stage delivery, not measured chemical kinetics. Balance readings are quasi-static ideal references: air buoyancy, jet momentum, vibration, cable/pipe forces, real instrument calibration and mass-energy corrections are omitted. Tare must include the hardware actually supported by the selected platform. Flow glyphs have no represented hold-up volume; do not call their paths calibrated hydraulics. Computed precision does not establish instrument accuracy, and model closure is not independent experimental validation.
