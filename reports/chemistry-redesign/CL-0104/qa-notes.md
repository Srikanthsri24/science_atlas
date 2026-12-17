# CL-0104 final QA notes

Visual review corrected the isometric cube projection so the three exposed faces meet correctly. The rigid initial wireframe is a reference size, not added salt. Physical instanced cubes retain the frozen material volumes and schematic separated positions.

One initial test assumed the coarse2g sample would remain at300s in the high-flux control; model and independent calculation show both samples have exhausted by then. The rate-ranking check correctly uses90s, when the fine sample is exhausted and coarse sample remains. No scientific model was altered to satisfy the test.

Browser V8 and the Node test runtime differ in the final digits of a few17-significant-digit intermediate values. The initial exact saved-working comparison caught this. All formulas/prose remain exact; numeric tokens use relative3e-12, residual diagnostics absolute1e-12. In the actual60trial report,4959of4980blocks are exact and21fall within that tolerance. Inputs, writing, all table fields and the rest of the HTML match exactly. This is not claimed as a byte-identical export.

Guide240s,2Dmanual120s andmobile3D120s completed at1x without seeking. Moving canvas-only frames confirm shrinkage and transfer arrows. Camera checks compare canvas pixels after native drag and wheel, then exact reset. Responsive checks wait for actual viewport and canvas dimensions. The complete-glass button is correctly absent on analytic views; QA selected a physical view before toggling it.

All verification is internal engineering review. Independent expert and official curriculum certification are not asserted.

Follow-up: glass cutaway is now hidden for grain-only close-ups as well as analytical views.18scene/mode combinations checked;2D already hides glass controls. The final40.18sVitebuild includes this contextual-control correction and CL0105. Original numerical model, report and recorded observations are unchanged.
