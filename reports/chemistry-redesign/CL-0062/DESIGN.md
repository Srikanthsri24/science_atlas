# CL-0062 three-reference indicator redesign

Preserve known ideal reference pH, non-perturbing tracer, metered whole-drop gravity flight, instant arrival mixing and per-station pigment/liquid budgets. Colour anchors and opacity are chosen qualitative references, not calibrated anthocyanin spectra or unknown-sample pH measurement. Neutral pH remains 7 at the 25°C ideal reference.

Build three supported calibrated vessels and separate matched dispensers. Initial samples must be colourless before pigment arrives. Stock and airborne drops use the extract reference colour; vessel tint follows known buffer pH only after actual pigment arrival. Pigment-free dosing moves clear liquid without painting colour. No-dose control has no falling drops. Use real volume-normalized drop meshes and correct 8 cm bottom clearance, with a slow-motion first-flight sequence, release/arrival counters and exact event snapshots.

Guide 210 s; manual 120 s spans 65 physical seconds. Three selectable samples require the shared viewer to accept typed multiple selections while preserving existing two-sample viewers. Optional dot colours label the three known categories. Include fourteen original worked steps, grouped observation tables, per-saved-trial calculations and exam report compatibility.

Status: baseline/source audit and model adapter prepared; views/tests/browser verification pending. 61/270 verified; batch003 10/25. Shared generic viewer change needs old two-sample browser regression as well as strict Studio TypeScript.

Implementation checkpoint: new CabbageStudio, World, Illustration and precision-preserving report adapter routed locally. Eleven numerical targets and 347 total regression tests pass; strict all-Studio TypeScript passes. Browser full 210 s guide being watched at 1x; observed first-flight, matched colours, pigment-free transfer and no-dose states. Found small-width SVG header/footer overlay collisions; correct before verification. Landscape 3D ledger moved out of apparatus view (same inventory remains in caption, controls and notebook), improving usable framing. Legacy geometry/records/models preserved.
