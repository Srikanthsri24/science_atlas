# CL-0061 internal scientific and implementation review

This is an internal engineering consistency review, not independent-expert or official curriculum certification. Original carbonateGas, geometry, record and saved-input schema remain preserved.

CaCO₃ + 2HCl → CaCl₂ + CO₂ + H₂O sets maximum extent from the limiting reagent. Stable exponential residuals preserve tiny positive remaining reactants. Independent elemental mole balances check C, Ca, Cl, H and O; an independent RK4 extent integrator agrees within 1e-13 mol for the tested limiting regimes. These are numerical consistency tolerances, not measurement accuracy or material kinetic calibration.

The closed system retains initial air. Total ideal gas PV balance uses air plus generated CO₂; syringe and dead-space partitions each sum to their total inventories. Shrinking solid frees gas space, so piston expansion is generated gas-equivalent volume minus freed solid displacement. The syringe mixture is not pure CO₂. Reacting contents exclude unchanged initial air on both sides of the mass budget. Source solution volume is held at the initial acid volume; no CO₂ dissolution, water vapour, leakage, friction or heat balance is added.

Independent triangle-volume integration verifies solid and cavity-excluding fluid. The 150 mL polygonal flask profile is independently integrated by area; the syringe has a 10 cm² section and 200 mL reference capacity. Maximum carbonate remains separated and immersed at minimum liquid volume. Sixteen weighted cubic forms are a geometry reference, not actual marble morphology or calibrated grain kinetics. The routed delivery tube has a declared 5 mL reference dead volume rather than volume inferred from the simplified route. Directional tags carry assigned rate weights after positive extent and fade; no literal molecular flow or bubble hydrodynamics is claimed.

The 210 s guide explicitly resets separate preparations for carbonate limitation and the two blanks. The original acid-limited reference is restored at the end. Manual playback spans 600 physical seconds over 120 presentation seconds. The full apparatus is supported and calibrated; portrait gas detail rolls the camera and crops rod/context to enlarge the actual 0–200 mL scale. The context title and stands are hidden in the focused scale view to avoid obstruction. The status and gas-fraction overlays sit beside the scale.

Eleven targeted checks and 336 regressions pass. Final browser, export and acceptance receipts are separate; this note does not itself mark the lab verified.

## Calculation and visual corrections

Substituted mole values now retain up to 12 significant digits. The finite extent 0.00199975318039 mol must not be prematurely rounded to 0.002000 before calculating gas volume. A dedicated arithmetic test reproduces the displayed rounded gas and piston results from these substitutions. Stable remaining-reactant formulas explicitly show excess plus exponential tail, avoiding cancellation. All original 30 calculation topics and units remain; the legacy generator and schemas stay untouched. This is computational precision, not measured material accuracy.

The numeric syringe sprites use a dedicated high-resolution number aspect rather than tiny numbers inside a wide text canvas. Portrait scale details hide context title/stands and crop the rod beyond the scale; overlays sit beside the 0–200 mL labels. Full overview bounds include the complete maximum-travel apparatus, bench and title. Tablet/panel/compact maximum-travel captures verify fit. The 2D delivery route now visibly joins the syringe, and the flask base/liquid ellipses match the solid projection.
