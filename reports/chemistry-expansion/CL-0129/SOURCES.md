# CL-0129 research — primary pages retrieved 2026-11-28

Initial numerical model and apparatus geometry are implemented; research and review remain in progress.

NIST ethanol condensed-phase thermochemistry: https://webbook.nist.gov/cgi/cbook.cgi?Name=ethanol&cTC=on . Molecular weight46.0684. Publisher lists liquid formation enthalpy average−276±2kJ/mol and several combustion entries, including Chao/Rossini1965−1367.6±0.3kJ/mol and Green1960−1367.0±0.42kJ/mol. The subscriptliquid labels the fuel state; do not infer the product-water convention solely from this notation. Candidate textbook−277.69 is not the retrieved publisher average and must not be attributed to it.

NIST methanol condensed-phase thermochemistry: https://webbook.nist.gov/cgi/cbook.cgi?Name=methanol&cTC=on . Molecular weight32.0419. Publisher lists multiple liquid formation enthalpies, including−239.5±0.2kJ/mol (Chao/Rossini1965), and different historical entries; combustion−725.7±0.1kJ/mol (same authors),−726.5±0.2(Green1960). Candidate textbook−238.66 is not the displayed selected central value and must not be silently substituted.

Next: select and document one consistent reference convention, verify water phase/change reference if needed, avoid mixing incompatible formation/combustion reference entries or claiming uncertainty/calibration not modeled. Chosen heat capacity, capture and loss coefficients also need explicit assumptions and supported temperature ranges.


## Implemented reference choices

Initial model now implemented; not reviewed. Select the same Chao/Rossini1965 central combustion entries listed on the current WebBook pages: methanol−725.7kJ/mol with M32.0419g/mol; ethanol−1367.6kJ/mol with M46.0684g/mol. These are identified historical measurement entries, not a claim of the latest recommended values or exact experimental precision. Treat the release as a gross/liquid-water reference. Capture fraction0.1–0.6 is an illustrative effective fraction; unrecovered energy includes exhaust/phase energy. No actual exhaust condensation is measured.

UCLA Physics5B, Specific Heat and Phase Changes, retrieved2026-11-28: https://dbauer.physics.ucla.edu/5b/02-specific-heat-and-phase-changes/ . Direct source supports the teaching relation Q=mcΔT and approximate liquid-water c=4.18J/(g°C). This supports the stated constant-Cp approximation, not precision thermometry or wide-range calibrated water properties.

NIST TN2126 original PDF https://nvlpubs.nist.gov/nistpubs/TechnicalNotes/NIST.TN.2126.pdf was retrieved but is explicitly withdrawn/archived, superseded2026-02-11 by2126-upd1. Do not call it the current edition or use its numerical recommendations as current. DOI for replacement https://doi.org/10.6028/NIST.TN.2126-upd1 was inaccessible in web tool; publisher search result get_pdf.cfm?pub_id=935736 returned the same archived original, so replacement content has not been verified. This does not change the separately retrieved current WebBook historical entries used above. Additional product-water convention documentation is being recorded explicitly.

The archived NIST TN2126 overview (printedp251/PDFp259) and gross/net table heading (printedp353/PDFp361) were read specifically for their phase convention: gross standard-reference heat has liquid-water products; net has gaseous products. Used only as a historical explanation of this unchanged convention, not as the current2026edition or its recommended numerical values.
