# Final engineering checks and revisions

The piston rod originally had only 4 cm length and could terminate inside the calibrated barrel. The final rigid rod is barrel length plus 4 cm. The push plate remains outside the barrel for every supported volume; both drawings and meshes use this geometry. Stopper, cap and bench contacts were aligned without changing the frozen scientific model.

Orthographic annotations originally enlarged across narrow screens and obscured graduations. Final transparent sprite annotations retain readable screen size and avoid opaque label blocks. The existing physical renderer uses continuous rendering. Demand rendering and automatic native-input pause prototypes were removed; explicit pause provides stable inspection.

Native camera acceptance compares only the canvas across separate rendered frames. Whole-page hash differences could reflect toolbar focus, and early screenshots after a format change could contain stale dimensions. Those attempts are retained separately and not counted. All ten final physical-view/format combinations visibly changed under drag and wheel, then returned to exact initial canvas pixels on reset.

Final full 240 s 2D guide and 120 s mobile portrait 3D playback ran at 1x without seeking after all source changes. Moving and terminal canvas frames show piston displacement with calculated gas readings. The earlier short-rod playback artifacts are historical, not final acceptance evidence. UI and export verification is internal engineering review, not independent scientific expert certification.
