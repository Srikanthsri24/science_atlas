# Private source discovery — 2026-11-28

- https://openstax.org/books/chemistry-2e/pages/11-5-colloids — colloidal scattering and suspension/dispersion distinctions. Scattering alone is not used as a unique classifier.
- https://pubs.usgs.gov/sir/2007/5008/pdf/sir20075008.pdf — Primary search-index excerpt gives the Stokes settling equation with buoyant density difference, viscosity and units. Direct full-PDF fetch returned403; obtain/read an accessible primary full text before finalizing the implementation review.
- https://www.epa.gov/sites/default/files/2020-06/documents/swtr_turbidity_gm_final_508.pdf — optical-design dependence, scattering/absorption and multiple-scattering limitations. Do not label model side power as calibrated NTU.
- https://ntrs.nasa.gov/citations/19740014231 — settling-based size methods as context; not used as an aqueous nanoscale validation source.

Retain references in private QA records only. No external reference links in student views. Sources do not establish official Class9 mappings or independent human certification.

## Additional accessible primary evidence

- https://pmc.ncbi.nlm.nih.gov/articles/PMC11802780/ — original 2025 Scientific Reports experiment. Read the introductory force-balance/terminal-velocity and wall-effect discussion; its Newtonian baseline is relevant, not its non-Newtonian fit. The search-index equation includes the buoyant density contrast. A later find request returned a browser-check page; no bypass was attempted.
- https://narac.llnl.gov/sites/narac/files/2024-02/UCRL-AM-212798.pdf — accessible original LLNL model guide, contextual Reynolds-number/Stokes-regime discussion. Its atmospheric simplification is not substituted for aqueous buoyancy.
- A second USGS chapter link also returned403; a Cambridge excerpt returned503. Those unavailable full texts are not claimed as fully read.

## Final chosen model boundaries

The small-particle control is an explicitly assumed persistent dispersion over0–3600physical seconds, not a nanoscale Stokes/diffusion solver. The large-sphere branch uses the independently derived drag/buoyant-weight balance v=2r²(ρp−ρf)g/(9η), r2–10µm, medium density1000kg/m³, particle density1000–2500kg/m³ and viscosity0.8–2mPa s. All supported corners remain Re<0.02. Cell is10×10×100mm internally (10mL); particulate mass0–2mg gives volume fraction≤0.0002. Settled bed volume is omitted under that dilute approximation; markers do not depict true bed volume.

The supplied coefficient0–10m⁻¹per preparedmg produces τ≤0.2 over10mm. It is a matched phenomenological input, not a Rayleigh/Mie prediction. The optical single-interaction reference separates direct, diverted, collected and uncollected power, and background. Finite detector-band integration uses a weighted mixture of ray intensities. This original ideal model is not certified turbidity or an instrument calibration.
