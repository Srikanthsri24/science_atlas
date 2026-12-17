# CL-0107 preliminary model review — not upgraded or verified

Read saltCorrosion.ts in full while CL-0106 browser QA is blocked. Remaining source files must still be read before implementation.

The existing model compares two matched coupons under a conditional ohmic/oxygen-transport ceiling. It is not a calibrated corrosion-rate law. Dilute mode derives conductivity only through 0.05 mass percent. Entered-property mode treats density, conductivity and oxygen as explicit independent inputs. The maintained carrier bath supplies external oxygen and hydration water; it is not the finite accessible oxygen account of CL-0106. Preserve that distinction in apparatus, flow arrows, balances and reports.

Primary Fe(II) dissolution charge is 2F per mol Fe. Further maturation contributes an additional equivalent F per mol Fe, so total oxygen is 3/4 mol per mol Fe. Do not use the cathodic oxygen flux alone when computing the maintained-bath transport ceiling. Stop instantaneous current and motion exactly at finite iron exhaustion; keep mean current and accumulated charge distinct. Selected coupon mass and area set equivalent thickness; never exaggerate a quantitative thickness without labelling magnification. A selected retained hydrated product is not a measured rust volume, density, pitting pattern or coverage. Real salt effects cannot be inferred from one universal rate-versus-concentration slider.

Next work remains finish CL-0106 first. No lab verification or batch credit is claimed here.
