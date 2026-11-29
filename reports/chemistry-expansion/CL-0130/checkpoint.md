# CL-0130 checkpoint

Completed internal functional/numerical review on 2026-11-28. The earlier chronological notes below describe development checkpoints, not the current availability. See review.json for the frozen final evidence.

Implemented oxygenBudget.ts with explicit CO2/CO/carbon-reference allocation, finite methane/oxygen, prescribed conversion, gas-water heat reference, C/H/O accounts, remaining reactants and analytic full-conversion feasible-region vertices/area. Reuses verified immutable CL0128 formation-reference constants, keeping gas-water basis separate from129liquid-water basis. Nonzero preparation amounts below1e-12mmol are explicitly unsupported; no hidden clipping.

Five initial tests passed: same1mmol fuel/1.5mmol oxygen can support distinct selected balanced products; absent/insufficient/point/unrestricted region cases;1080allocation/stock/progress cases close all three element accounts; oxygen-limited extent is explicit; invalid fractions/ranges/tiny unsupported stocks reject.

Not yet independently validated. Next: an independent high-precision mixture oracle and independent clipping algorithm, boundary/near-boundary and seeded tests, then original interactive mixture-budget board plus metered apparatus2D/3D, >=60s state-changing guide, notebook/formulas/exam export and runtime/responsive review. Do not infer actual CO/soot yield, flame colour, temperature, kinetics or product probabilities from this formal family. See implementation-plan.md.

Last published125; local reviewed129; next push150. Goal remains active for all270. Preserve146pre-existing staged blobs.


## Independently validated model and initial viewer implementation

The initial floating-point model exposed cancellation near oxygen exhaustion. It was first stabilized, then upgraded to exact canonical-decimal rational stoichiometry in stoichiometricRational.ts so decimal simplex/oxygen thresholds match entered values. Source decisions and balances are exact before converting outputs to display numbers. The independent Python oracle uses exact Fraction(str(input)) arithmetic and generic half-plane clipping, unlike the analytic JS region formula. The older binary-input oracle convention was intentionally replaced to match this explicit decimal input contract, not hidden with broad tolerances.

Latest evidence:1998grid/boundary/decimal-edge/seeded cases,54706independent fields passed;16 numerical/region corruptions rejected. Ten core/geometry/guide tests passed. Decimal0.1/0.9 and0.1/0.1 at exact oxygen thresholds are covered, as are positive1e-12 near-exhaustion surpluses. The pointer inverse map snaps to1ppm using integer allocations, keeping decimal boundary selections valid. Future UI sliders must likewise use integer-millionth coordinates when clamping x+y<=1; avoid raw1-x endpoints such as0.30000000000000004.

Implemented oxygenBudgetGeometry.ts and a180second guide: preparation budgets, oxygen-poor partial conversion, two equal-oxygen/different-product allocations, then oxygen-rich selected complete channel. Flow markers represent correspondence, not kinetics. Geometry includes finite amount-gauged gas reservoirs, a real interactive mixture triangle and consistent0–4mmol product account bars. Original OxygenBudgetViewer.tsx now contains bothSVG andR3F versions, board click/keyboard inverse mapping, feasible-region fill, cursor, metering feeds, labels and camera controls. CSS is scoped to chem-oxygen-budget. Whole-project initial viewer TypeScript62375 terminal0.

Still missing: route/controller integration, persistent notebook, worked substitutions/exam report, independent report validation/mutations, actual full2D/3D playback/native selection/resize/export/persistence/browser review and final regression/build/frozen review. No CL0130 ready/implemented claim. Local reviewed129, published125, nextpush150. No live checks remain for this checkpoint.

## Integrated development preview and practical validation

The route/controller now integrates the new viewer with the 180-second guide, a separate 60-second chosen-allocation correspondence sweep, canonical-decimal-safe fraction sliders, fresh-preparation notices, four comparison presets, and a persistent notebook. Five observation tables cover preparation, products/remaining reactants/heat, C/H/O accounts, full-conversion feasibility and polygon corners. The standalone exam-style HTML report contains 24 original worked substitutions per observation, including original-input expressions for very small remaining reactant amounts.

Whole-project integrated TypeScript session39398 finished with exit0. All13 focused model/geometry/record tests passed. The independent Python report checker passed30 fixture observations,720 worked substitutions and68 polygon corners;16 deliberately corrupted reports were rejected. Source/export/report evidence is under this directory. The existing129-review catalogue is unchanged; CL0130 remains in_progress until runtime evidence, responsive checks and final gates are complete.

Actual 2D guide reached180 seconds and its correct oxygen-rich endpoint. The full 3D guide is running in Chrome; its changing accounts were observed at39.7,70.6 and88.5seconds. Remaining: complete runtime guide observation, manual60second sweep, native triangle/orbit/wheel, boundary/zero/max preparations, notebook export/persistence, responsive formats/modes, final regression/build and frozen review. A full regression session45697 and integrated Vite session4471 were launched; poll those handles rather than restarting them merely because no log output is visible.

## Final reviewed state

CL0130 passed internal review, frozen29source hashes and30evidence hashes.2359independent cases/64962fields and16numerical corruptions;30fixture observations/720workings/68corners and16report corruptions;25actual browser observations/600workings/53corners passed. All3730regression tests passed; final15focused/navigation tests, TypeScript19865 and Vite99027 finished successfully. Actual complete180second2D/3D guides, separate60secondchosen-allocation sweep, native2D/3D selection, keyboard, orbit/wheel/reset, boundary/zero/max preparations, displaytoggles, persistence/download and96responsive layouts were verified. Enlarged local3D labels and prose spacing fixed during visual review. Restored light theme/default viewport; CUA phase completed exactlyonce.

Catalogue and progress now130/270reviewed, CL0131in_progress, published125, nextpush150. No claim of independent human expert review or official board verification. Reviewed catalogue rebuild session80662 finished with exit0; source/public/dist catalogue bytes match at130ready. The post-catalogue navigation check completed with exit0; its evidence is reviewed-navigation-tests.txt. Goal remains active until all270are verified.146pre-existing staged blobs remained unchanged.
