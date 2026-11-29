# CL-0131 — Biodegradation versus physical fragmentation

Status: in progress; not reviewed. Class 8 is an editorial learning path pending official board/year mapping.

Build two parallel, original aerated reference respirometers (susceptible and persistent reference behaviour), each with an inlet CO2 scrubber, inoculated vessel, moving conceptual air route and downstream CO2 account. Include a matched inoculum blank. Do not represent captured CO2 as a liquid level or claim trap calibration. A transparent cutaway shows material pieces and a separate conceptual carbon ledger. Physical fragmentation changes coarse/fine substrate pools without removing carbon. Biological uptake partitions substrate carbon into new biomass and respiratory CO2; biomass turnover returns carbon to CO2. Two simultaneous traces and observations compare both material-reference models under identical conditions.

Model, in mg carbon and days:

- Initial material carbon C0. Original illustrative k0 = .12/day (susceptible reference) and .001/day (persistent reference); these are not measured paper/plastic or environmental lifetime data.
- Activity multiplier a in [0,1], effective uptake k = a*k0 and biomass turnover d = a*d0. a=0 models no biological activity; it does not mean a physical sterile procedure was validated.
- Independent physical-fragmentation rate f in [0,.3]/day. Coarse Cc = C0 exp(-(k+f)t), fine Cf = C0 exp(-kt)(1-exp(-ft)); residual substrate S=Cc+Cf=C0 exp(-kt). Both size pools have the same selected uptake rate, so changing f alone does not change mineralization in this deliberately decoupled model.
- Biomass yield Y in [0,.6]. B'=Y*k*S-d*B with B(0)=0. Stable analytic solution uses the convolution of exp(-kt) and exp(-dt), including k=d, zero activity, zero turnover and t=0 limits.
- Respiratory carbon R = C0(1-exp(-kt))-B. Carbon closes as Cc+Cf+B+R=C0. Biomass carbon is not counted as CO2 mineralization.
- CO2 mass = R*(44/12), theoretical total CO2=C0*(44/12), using explicitly approximate classroom molar masses, not a precision molar-mass measurement.
- Capture eta [.5,1]; net captured sample CO2=eta*CO2. Matched background contribution b*t is added to gross trap account; subtract blank and divide by known model eta to recover sample CO2. Eta is supplied model information, not inferred from two readings. Zero C0 means normalized percentages are undefined.
- Controls: C0 0–20mg C, days0–60, activity0–1, f0–.3/day, Y0–.6, d0–.08/day, capture.5–1, blank0–.2mgCO2/day. No oxygen limitation, nutrient depletion, lag/adaptation, sorption, dissolved inorganic carbon, anaerobic products, size-dependent biological surface effects or real trap chemistry. Not a complete OECD301 or compostability certification.

At least180seconds of animated explanation, with explicit simulated-day compression. Compare active biology, activity suppression, physical fragmentation alone, blank correction and two distinct reference-rate curves. Pause/seek/manual>=60second experiment controls. Need original responsive2D/SVG and3D/R3F, camera controls, correct labels, working cutaway/flow toggles, practical notebook with exact parameter provenance, carbon/CO2/blank observation tables, formula substitutions and exam-style export.

Validation before ready: independent high-precision analytic and ODE/integration checks; boundary/near-equal rate tests; carbon conservation and fragmentation-independence; corrupt-result rejection; report expression checks; real2D/3D guide playback and native controls; phone/tablet/laptop/TV formats/theatre; persistence and download; whole-project regression/TypeScript/build; frozen source/evidence ledger. Do not mark ready based on a title, shared decorative animation or a generic material lifetime claim.
