# CL-0126 — Balance atoms in a simple reaction model

Status: planning; no implementation or passed review claimed.

Class8 editorial investigation: use finite whole-molecule tiles in separate reactant/product trays to build the water equation2H2+O2→2H2O. Students change coefficients without changing molecular subscripts, count H/O on each side, inspect shortages/surplus and complete a conserved atom mapping. This is a symbolic inventory investigation, not an ignited hydrogen experiment, molecular collision simulation, reaction rate or energy model.

Distinctness: CL-0159 is reserved for the later Class9 general balancing investigation across several equations and broader stoichiometric reasoning. CL-0126 focuses on one simple molecular equation, indivisible whole-molecule counts, independently editable sides and explicit atom-by-atom matching. CL-0056 remains the actual dissolving mass-balance experiment; CL-0027 remains balance-apparatus metrology. Existing IDs and concepts are preserved.

Implementation requirements: original SVG molecular workbench and original 3D ball-and-stick trays, labelled element counts in addition to colours, coefficient controls and selected atom highlighting,180second guide with at least60seconds of visible atom mapping/rearrangement explained as storyboard not kinetics. Display shortest integer ratio versus equally balanced multiples. Detect empty0=0 and reject it as a chemical equation. Cannot accept independently changing molecular subscripts as balancing.

Practical record: aim, prediction, materials/model, coefficient table, separate element counts, differences, mapping totals, balancing decision, primitive ratio and worked coefficient substitutions, observations, conclusion and limitations; literal student text escaped in downloadable report and persisted locally. No fabricated measured mass or reaction yield.

Verification: independent integer count/reduction/mapping oracle across every offered coefficient combination; guide conservation and boundary tests; report cell/formula/substitution checking and corruption rejection; full actual2D/3D guide playback, native3D controls, labels/select/coefficients, no-overflow layouts at six sizes/twoformats/normal+theatre, save/reload/download; TypeScript/build/full regression and frozen internal review. Official board mapping remains pending until separately verified.
