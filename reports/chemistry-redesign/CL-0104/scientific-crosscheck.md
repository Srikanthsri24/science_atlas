# CL-0104 engineering crosscheck

Internal engineering review only. No independent expert, official-board or physical apparatus certification is claimed.

OpenStax Chemistry 2e, 11.3 Solubility, was read to distinguish an equilibrium solubility limit from the current amount dissolved and to distinguish saturated from unsaturated preparations: https://openstax.org/books/chemistry-2e/pages/11-3-solubility . The lab retains its rounded bulk reference 0.36 g salt per g water at fixed 25°C, not experimental precision or nanoparticle thermodynamics.

OpenStax Chemistry 2e, 12.2 Factors Affecting Reaction Rates, was read for the general surface-contact principle: subdivision exposes more solid surface. This is background only, not a calibration of NaCl dissolution or a claim that dissolution is a chemical reaction: https://openstax.org/books/chemistry-2e/pages/12-2-factors-affecting-reaction-rates . No source passage or asset was copied into the experience.

Frozen model assumptions: equal separated cubic grains, all six faces wetted; chosen saturation-normalized flux J, density2.17 g/cm³; remaining-drive factor max(0,1−total dissolved/capacity). Numerically integrate fractional edge loss with original0.05 s RK4. Initial dissolved salt and new dissolution remain separate. Original salt and whole-mass accounts close. Water density1g/mL and apparent dissolved volume0.28mL/g are drawing approximations. Mixture envelope includes solid volume; do not count it again as pure solution. Fixed cubes omit gravity, settling, contact shielding, fragmentation, agglomeration and real diffusion-layer dynamics. No heat/stirring laws are introduced.

Independent verification integrates newly dissolved mass with a different midpoint method and0.005s steps, compares derivatives, checks surface multiplication, mass/volume/capacity and supported controls. Zero flux in unsaturated water is not equilibrium. Grain count changes rate under this bulk model; do not generalize size-independent solubility to arbitrary nanoscale solids.
