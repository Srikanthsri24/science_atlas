# CL-0126 · Atom conservation workbench

Status: rebuilt, testing in progress. Not yet verified or published.

The six original files were read completely and hashed without alteration. Baseline 2D, 3D and notebook DOM captures are retained. The original implementation already had a defensible symbolic inventory model, fixed molecular subscripts, complete calculations and export. Its presentation lacked explicit unmatched-atom emphasis, useful close-ups, separate practical navigation and saved-observation calculation selection.

The redesign retains the canonical atom inventory, geometry, guide provenance, tables, calculations and report serializer. Three-minute guide and two-minute manual correspondence sweep explicitly distinguish display time from physical kinetics. Whole-equation and separate molecular close-ups support inspection; one-to-one paths and moving labelled tokens do not add chemical atoms. Amber rings identify unmatched atoms. Whole-equation trays are distinct representations of equation sides, not additive inventories in a vessel. Connectivity drawings are schematic, not measured molecular dimensions or an energy-minimized structure.

All 343 coefficient triples (0–6 inclusive) are covered. Independent element constraints are a=c and c=2b; only 2:1:2, 4:2:4 and 6:3:6 are nonempty balanced options in this range. Empty equality is not accepted. The six-total-atom counterexample 1:2:2 remains unbalanced because its separate element counts differ.

Legacy notebook fallback is read-only; new writes use a distinct studio key. Existing 12 observations and 14 writing fields were captured via the actual browser. Exact migration verification is pending comparison with baseline, not inferred from rendering.

A first browser check found inherited height:100% on direct children consumed the scientific frame with the HUD. Scoped flex/height corrections now reserve separate scientific and readout rows. Further responsive checks must verify actual scientific area and containment, not merely page width.

Scientific reference (internal audit only): OpenStax, Chemistry, §4.1 Writing and Balancing Chemical Equations, https://openstax.org/books/chemistry/pages/4-1-writing-and-balancing-chemical-equations (consulted 2026-12-17). Supports per-element coefficient × subscript counting and preservation of substance identity. The learner UI retains company branding without an external references panel. This is not an official board mapping or independent expert certification.
