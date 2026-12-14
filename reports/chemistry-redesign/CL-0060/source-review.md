# CL-0060 scientific and implementation review

Internal engineering review, not independent expert certification or official curriculum mapping. Original coolingCrystalGrowth, geometry and record sources are preserved.

Two matched covered preparations start at 80°C with no solid. Linear 80→20°C temperatures are prescribed over different durations and held afterward. Solubility is a coarse piecewise interpolation on grams per 100 g water. No heat-balance prediction, evaporation or solvent inclusion is introduced.

The positive numerical scheme couples effective-site birth and surface growth. New sites consume real solute mass, already included in total solid. Effective sites may be fractional. Current rates cannot be multiplied by the whole elapsed time to obtain integrated inventories. The independent RK4 reference at 0.01 s agrees with final solid mass within 0.002 g for both default programs; site count differs by less than 0.5% for the source 0.05 s scheme and improves at 0.025 s. These are numerical consistency tolerances, not measurement accuracy or calibrated kinetics.

Independent oriented mesh-volume integration checks solid and cavity-excluding liquid inventories. Maximum solid forms remain separated, inside the vessel and immersed. Twenty-one fixed apparatus forms represent total solid volume; their count is not the effective population. Mean equivalent spheres instead represent X/N volume at a shared drawing scale. The original density/solution-volume approximations are drawing assumptions. Equivalent spheres are not actual crystal habit, literal counts or a measured size distribution. Transfer tags have assigned rate weights and fade near zero rather than implying vigorous transfer at near-equilibrium.

At equal elapsed times the temperatures can differ. Compare after both reach 20°C before interpreting cooling-history effects. The default result of fewer effective sites and larger mean equivalent radius for the slower program is a chosen-model outcome, not a universal experimental guarantee.

Eight targeted checks and the broader 325-test suite pass; strict Studio TypeScript is clean. Browser, report, persistence and final acceptance evidence are separate. This note does not by itself mark the lab verified.

## Visual correction during testing

At the maximum equivalent-radius case, the 2D landscape circles overlapped program headings and the 1 cm references. The landscape drawing scale was reduced from 75 to 60 SVG units/cm, and the scale bars now derive their width from that same scale. Both samples keep the same scale within each orientation. The maximum-radius desktop and mobile captures verify clearance; underlying physical values are unchanged.
