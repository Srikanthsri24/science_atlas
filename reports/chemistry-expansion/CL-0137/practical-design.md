# Practical: compare treatment mechanisms and their limits

## Aim
Compare where water, suspended tracer, dissolved salt, adsorbable dye and expected viability-marker equivalents go in four selected reference models.

## Recording instructions
1. Record the initial volume and every tracer quantity, selected capture fraction, cartridge capacity, log-reduction reference and recovery fraction. Keep units beside every value.
2. Use four fresh equal aliquots. Never reuse the output of one comparison as the input of another unless explicitly investigating a different combined process.
3. Record normalized progress and the selected method. Progress does not establish equal physical processing time across methods.
4. For screen/carbon/separation, sample the collected pool; for closed-batch disinfection, sample the batch. Record the sample location in every row.
5. Record remaining and collected water, retained solids/dye, active and inactive marker equivalents, and dissolved salt in each relevant pool.
6. Calculate collected/batch concentrations only when sample volume is positive. Write Undefined when it is zero.
7. For carbon, record both collected mean dye concentration and current outlet concentration. At the capacity threshold, the right-hand outlet can change while the collected mean remains zero.
8. Compare all five conservation accounts. Repeat at a changed input while fixing the other selections.

## Required observation tables
- Preparation: trial, method, source volume (mL), suspended tracer (mg), salt (mg), dye (mg), active marker equivalents, capture fraction, capacity (mg), selected log reduction, recovery fraction, normalized progress.
- Compartment account: trial, compartment, water (mL), suspended tracer (mg), salt (mg), dye (mg), active equivalents, inactive equivalents, retained suspended tracer (mg), retained dye (mg).
- Assay: trial, sampling location, sample volume (mL), suspended tracer (mg/L), salt (mg/L), mean dye (mg/L), active equivalents/mL, current outlet dye (mg/L or Undefined).
- Checks: trial, water balance (mL), suspended balance (mg), salt balance (mg), dye balance (mg), marker balance (equivalents), ideal latent-energy contribution (J, separation only).

## Worked reference values at complete progress
Using 200 mL, 200 mg suspended tracer, 400 mg salt, 10 mg dye, 20,000 active marker equivalents, capture fraction 0.9, carbon capacity 6 mg, selected log reduction 3 and recovery 0.6:

- Coarse screen: retained suspended tracer = 200 × 1 × 0.9 = 180 mg; collected suspended tracer = 200 − 180 = 20 mg. Collected concentration = 20 / 200 × 1000 = 100 mg/L. Salt concentration = 400 / 200 × 1000 = 2,000 mg/L.
- Carbon: retained dye = min(6, 10 × 1) = 6 mg; collected dye = 10 − 6 = 4 mg; collected mean = 4 / 200 × 1000 = 20 mg/L. After transfer has finished, current outlet concentration is Undefined because there is no ongoing flow.
- Selected disinfection: active equivalents = 20,000 × 10^(−3 × 1) = 20; inactive equivalents = 20,000 − 20 = 19,980. Active concentration = 20 / 200 = 0.1 equivalents/mL. Represented dissolved salt remains 400 mg.
- Ideal separation: recovered water = 200 × 0.6 × 1 = 120 mL; pot water = 200 − 120 = 80 mL. Pot salt concentration = 400 / 80 × 1000 = 5,000 mg/L. Latent contribution = 120 mL × 1 g/mL × 2,256.4 J/g = 270,768 J. This excludes sensible heating and losses.

## Exam report structure
Title; aim; selected virtual apparatus and assumptions; prediction; preparation with units; numbered procedure; completed observation tables; formulas; substitutions and calculated results with units; conservation checks; evidence-based conclusion; limitations. State that generated conservation closure tests the model accounts and does not independently validate treatment performance or establish real-water safety.
