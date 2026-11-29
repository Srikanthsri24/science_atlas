# CL-0133 private research

Accessed2026-11-28. Private implementation references,not student referral panels.

- US EPA archived educational page,Sorbents: https://archive.epa.gov/emergencies/content/learning/web/html/sorbents.html . Retrieved directly. It distinguishes surface coating from bulk uptake,notes water pickup and oil retention/recovery considerations,and explains that performance varies by material and oil. Treat as archived conceptual background,not current regulatory guidance or data for this original reference material.
- Oak National Academy,Separating liquids KS3 lesson: https://www.thenational.academy/teachers/programmes/science-secondary-ks3/units/separation-techniques/lessons/separating-liquids . Retrieved directly. It distinguishes pouring off a top layer from use of a separating funnel. This informs the visual/terminological distinction; no Indian official class mapping is inferred.
- NOAA weathering-processes page was indexed but direct retrieval was inaccessible: https://response.restoration.noaa.gov/oil-and-chemical-spills/weathering-processes-affecting-spills . Do not claim a full current-page review.

Selected densities,capacity,rate and film parameters are original illustrative inputs,not numbers attributed to these sources or measured named sorbent performance. Mass equations and tilted-volume geometry are original derivations requiring independent validation. The simulation must distinguish adsorption from absorption,top-pour decantation from bottom draining,and retained oil from destruction. No safe-water or real-spill-response certification is provided. Official board/year mapping and independent human expert review remain pending.

## Rendering implementation reference
Three.js installed source Material.js lines298–308 defines world-space per-material clipping: negative signed plane distance is discarded and renderer.localClippingEnabled must be true. Public official docs https://threejs.org/docs/ were checked 2026-11-28; hash deep links returned documentation index, so installed package source supplies the exact semantics used. Water plane normal(0,-1,0),constant=waterLevel retains points below interface; oil combines above-interface/below-top planes. Horizontal caps use original tested cylinder-section geometry, not borrowed assets. This is implementation documentation, not scientific expert certification.
