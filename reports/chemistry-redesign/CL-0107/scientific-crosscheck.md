# CL-0107 scientific scope cross-check

Internal engineering review; no independent-expert or official curriculum certification.

[OpenStax Chemistry 2e,17.6Corrosion](https://openstax.org/books/chemistry-2e/pages/17-6-corrosion) was checked for iron oxidation, oxygen reduction and further oxidation into a variable hydrated iron(III) product. The model selects a retained x=1 equivalent; it does not claim unique rust composition or predict flaking.

[OpenStax Chemistry 2e,17.7Electrolysis,Quantitative Aspects](https://openstax.org/books/chemistry-2e/pages/17-7-electrolysis) was checked for current/charge units and electron-equivalent stoichiometry. The implemented primary account uses Q=It and2F per mole iron. Further maturation is a separate equivalent; total redox equivalent is not primary circuit charge.

## Implemented reference assumptions

The resistance and steady oxygen-transport ceilings, chosen fraction, density, conductivity and diffusivity remain the original selected reference assumptions. No general empirical salt-only corrosion-rate law is claimed. The shared oxygen ceiling includes both cathodic oxygen and maturation demand: total oxygen3/4mol per mol iron with primary2F implies8F/3per mol supplied oxygen. The maintained bath is open; net oxygen and hydration-water inputs close the incremental material account. Constants are retained, not newly certified measurements.

Independent tests reconstruct432preparations, including zero boundaries, finite iron exhaustion, instantaneous versus mean current, Fe/O/H and mass closure. Exact coupon volumes and the inverse of the labelled enlarged thickness axis are checked. Reached-only histories include finite-exhaustion corners without showing future states as observations.

All133originalworkedblocks and10tables are preserved;7geometry/display calculations and1physical table are added. The60browserpreparations,1560mainfacts,360playerfacts,12780notebookfields,25200workinglines,8400reportblocks and62writingfields match independent fixtures exactly. Full report HTML is byte-exact. Native/complete-animation and final visual verification remain pending.
