# CL-0106 scientific model cross-check

Engineering review; independent subject-expert certification remains outside this record.

OpenStax Chemistry 2e, 17.6 Corrosion: https://openstax.org/books/chemistry-2e/pages/17-6-corrosion
Reviewed source distinguishes water/oxygen-dependent iron corrosion, variable hydrated products, electrochemical steps and loss of real rust. This virtual model deliberately selects a retained Fe2O3·xH2O equivalent and an illustrative exponential progression. It does not simulate electrochemical transport, real rates, flaking or pitting. Environmental water remains required even for x=0 accounting.

Independent numerical checks cover 648 preparations, Fe/O/H and mass closure, finite accessible oxygen, a stable tiny exponential argument, 128-facet Three.js iron volumes, and independently derived prepared-liquid displacement. Actual Three.js position buffers use float32: their integrated mesh volumes are checked within 2e-8 mL; analytic volumes retain tighter tolerances. A first stricter mesh check failed at a 7.5e-9 mL buffer rounding difference; the tolerance now explicitly reflects buffer precision rather than changing geometry.

Prepared compact cell levels include initial metal displacement. They remain prepared reference levels and do not infer variable rust volume. Brown patches are open qualitative cues, never measured coverage or density. No dissolved oxygen concentration or headspace pressure is inferred from the accessible oxygen account.

All 114 original worked blocks and seven original tables are preserved; 13 drawing-geometry substitutions and an additional physical-observation table are added. Browser and report acceptance remain in progress; do not mark this lab verified yet.
