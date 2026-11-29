# CL-0127 — Controlled combustion triangle

Implemented and internally reviewed; review.json records the actual checks, limitations and frozen source hashes. Earlier planning sections are retained as development history.

Focus: isolate the roles of fuel, oxidizer and sufficient thermal feedback in a selected virtual reference burner. Distinguish the initial ignition source from combustion heat that can sustain a flame after the igniter is removed. Avoid a decorative flame driven by a simple fuel && oxygen && igniter flag. Stopping an igniter must not automatically extinguish an established flame. A heat-removal control must actually debit the thermal account.

Distinctness: CL-0128 remains the later complete/incomplete fuel-channel comparison; CL-0129 calorimetry and fuel energy per gram; CL-0130 oxygen-availability/product comparison. CL-0127 concentrates on necessary conditions, controlled removal, conservation and heat feedback; do not silently merge or delete those future labs.

Candidate architecture to validate before implementation: finite reference fuel/oxidizer stocks; defined feed-controlled reaction channel with explicit prescribed-rate limitations; retained burner-body energy plus ignition power, reaction feedback and environmental heat loss. Use a persistent chronological control history so changing a valve does not rewrite earlier material/energy use. Every delivered/reacted/unreacted/vented quantity must be accounted for. No closed-vessel pressure or real flame-temperature claim unless actually solved. Constants, thresholds, kinetic limitations and valid ranges must be verified before code, not guessed as experimental measurements.

Original apparatus2D/3D: separate fuel and oxidizer reservoirs, identifiable valves/feed lines, reference burner, igniter and independent heat-removal element, real stock indicators and energy readouts. Animated flame geometry responds continuously to the computed reaction state; explanatory flow markers never become an additional material inventory. Minimum180second guide with>=60seconds of genuine state-dependent change. Contrast cold/no-fuel/no-oxidizer cases, igniter removal after establishment and cooling-induced extinction.

Practical: prediction, one-condition-at-a-time history, time-resolved observations, material/stoichiometric/energy substitutions, results and exam-style conclusion, stated reference assumptions and virtual-only scope. Independent material/energy oracle, corruption tests, full actual2D/3D guides, nativecontrols, saved-report audit, responsive checks and honest frozen review before ready.

## Implemented reference choice

Demand-metered CH4/O2 reservoirs: valves control access rather than continuing unreacted gas discharge. Reaction CH4+2O2→CO2+2H2O(g), prescribed hot-state rate10µmol/s, finite supplies. Illustrative reference-node heat capacity.02J/K, thresholdrise200K, passiveconductance.002W/K and retention.1; additionalcooling0–.02W/K and ignition0–2W. These are not actual methaneautoignition/flametemperature/calibrated apparatus parameters. NISTformationreferencegives802292J/mol forgas-water products.

Piecewise analytic linear thermal dynamics with exact ignition/extinction/stock-depletion events and chronological interval history. Positive small-time heat-loss integral uses a series to avoid cancellation; long cooling tails retain positive energy. Material accounts track CH4/O2left andCO2/H2Oformed, with C/H/Ochecks. Energy accounts include initialnode/igniter/reaction versus storednode/environmentloss/nonretainedreferenceexport. No undocumented mass clamp, future-history rewrite, physicalgas-volume/pressure, CO/soot, radiationoractualflame kinetics claim.

180second guide covers preparation, ignition, sustained burning after igniterremoval, fuelcut/reheat, oxygencut/reheat and coolingextinction.150seconds physical history within narration, then verification170–180. Primaryreferences, modelassumptions and separateplannedCL128–130scopes remain recorded.
