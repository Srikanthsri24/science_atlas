# CL-0130 — Oxygen availability and combustion product constraints

In progress; planning/research only, no implemented or passed review claim yet. Preserve the catalogue title and editorialClass8 mapping; official board mapping remains pending.

Distinct investigation: CL0127 studies ignition/thermal feedback; CL0128 compares three explicitly selected reference channels; CL0129 studies calorimetric heat measurement. CL0130 must investigate how a finite oxygen budget constrains possible product mixtures and conversion, while explaining that stoichiometry alone cannot predict the unique actual CO/soot yield.

Use the selected methane family with all hydrogen from reacted fuel assigned to H2O(g), explicit unreacted methane, and carbon allocated among CO2, CO and graphite-reference carbon. Let x be CO2 fraction and y the CO fraction, with x>=0,y>=0,x+y<=1. Oxygen consumed per reacted methane is r=1+x+0.5y. Finite maximum extent=min(initialCH4,initialO2/r); prescribed progress is a fraction of this capacity. Account for every C/H/O atom and all remaining reactants. Mixture formation-enthalpy heat uses the already verified gas-water references in CL0128; do not substitute the liquid-water basis from129.

Add a genuinely interactive feasible-mixture triangle, not merely another three-channel selector. For complete conversion of prepared methane, feasible x,y satisfy x+0.5y<=O2/CH4−1, intersected with the carbon simplex. With oxygen/fuel<1, no full conversion exists within this all-H-to-water family; report remaining methane and the family limitation. With zero prepared fuel, normalized full-conversion feasibility is undefined rather than a fictitious experimental success.

Key controlled comparison: 1mmol methane plus1.5mmol oxygen can balance either1mmol CO+2mmolH2O(g), or0.5mmolCO2+0.5mmolC(graphite reference)+2mmolH2O(g). Both consume all supplied oxygen and conserve every atom but have different selected product/enthalpy accounts. This demonstrates ambiguity rather than predicting a real oxygen-starved flame.

Original 2D/3D apparatus should combine finite metered methane/oxygen delivery accounts with an enlarged mixture-budget board and separate conceptual product accounts. Any product compartments are explanatory accounts, not invented selective physical traps. Do not encode an unverified flame colour, temperature, kinetic rate or actual soot morphology from oxygen amount. A >=60second state-changing guide must vary oxygen budget and visibly change feasible allocations, reacted extent, remaining fuel and accounts. Include observation tables, substituted workings and exam-style report, persistent input-only records, independent numerical/report validation and mutations, native interaction/full guide/format/viewports testing before ready.

Next: implement and independently validate finite mixture and clipped-polygon calculations before building geometry/viewers. Keep chosen allocation explicit at all times.
