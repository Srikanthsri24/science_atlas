# CL-0128 implementation checkpoint

Status: in_progress. Not reviewed or counted complete yet.

Implemented dedicated strict selected-channel core, conserved two-methane atom correspondence geometry, original SVG/R3F viewer, 180-second guide (three 60-second selected channels), persistent notebook, three observation tables and 20 worked calculations per observation, standalone exam-style report and class preview route.

Scientific scope: explicitly selected CH4-to-CO2/CO/graphite channels with gas-water reference. Finite mmol preparations, limiting capacity, selected conversion, remaining reactants, separate products, C/H/O accounts and standard-reference heat. Not real exhaust/kinetics/equilibrium/soot/flame-temperature/pressure prediction. Graphite is a reference; symbolic trays are not selective physical product traps. Sources in SOURCES.md; official class/board mapping pending.

Verified evidence:
- 2176 deterministic-grid/seeded cases, 41344 independent 70-digit Decimal fields; 15 numerical corruptions rejected.
- 29 fixture observations / 580 independent worked substitutions; 13 report corruptions rejected.
- Actual browser export: 12 observations / 240 worked substitutions, three tables 13/13/37 rows. Plan, conclusion and literal HTML note survived reload. browser-practical.html passes independent checker.
- Actual full 180-second 2D and 3D guides completed (2d/3d-playback-trace.json); 3D guide included live viewport tests. Later changes improved camera framing/label sizing/board transparency, without changing timeline or atom mapping.
- 48 corrected layouts: six viewports 390x844 through1920x1080, both formats/modes/normal+theatre. No horizontal page overflow; display and viewer contained; aspect error<.005; SVG text inside bounds. Portrait camera envelope then narrowed to match its actual geometry; geometry containment tests plus final phone screenshot verified this refinement.
- Native orbit/wheel/reset and 3D atom click passed. Keyboard SVG atom selection, label/connectivity toggles, class backlink/search/working-preview passed. Light/default viewport restored; final browser left Theatre3D guide50 paused.
- Zero oxygen, zero fuel, maximum stocks, all three selected channels, oxygen-limited conversion and guided30/90/150/180 snapshots recorded. 20 visible worked substitutions confirmed.
- Initial full regression3704/3704 passed after fixing missing route registry metadata. Later seeded numerical check found a false1.0842e-19mol oxygen remainder at full oxygen-limited conversion. Fixed exact stock exhaustion and added regression; latest focused11/11 passed. Updated full regression/build/type check still pending at this checkpoint.

Remaining before ready: await active gates; record exact successful outputs, freeze honest internal review and source hashes, advance catalogue/progress. Keep last published count125 and next push150. No user approval needed. All earlier staged work must remain intact.

Latest gates: whole-project TS session99958 terminal0; affected exhaustion core TS session92128 terminal0; exhaustion-fixed Vite build session48723 terminal0 (48.19s). Focused11/11 session38619 terminal0. Updated full regression session71886 remains live, last observed1932 lines; poll SAME handle. CL-0129 planning and primary research created while waiting, but no implementation/review claim. All146original staged blobs preserved at last verification.

## Passed internal review

Updated full regression71886 finished terminal0:3705/3705 tests. Frozen review.json contains24source hashes and36evidence hashes. Catalogue/progress now128ready, CL0129in_progress. Last published125; next push150. Whole-project TS99958/affected core92128 and exhaustion-fixed Vite48723 terminal0. Reviewed-catalogue Vite build started separately; poll its live handle and verify source/public/dist bytes before closing that build step. Goal remains active for all270labs.

Reviewed-catalogue build98909 terminal0. Source/public/dist catalogues byte-identical and128ready verified. CL0129core initial6tests passed separately; review count/publish state remain128local/125published, nextpush150.
