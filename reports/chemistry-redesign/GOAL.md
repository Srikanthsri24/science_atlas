# Chemistry Atlas quality upgrade — active project goal

Requested by the user on 13 December 2026. Covers all **270** investigations in the existing Classes 1–12 catalogue. This extends the unfinished implementation goal; it does not declare that goal completed. The conversation goal service currently holds the earlier goal in paused state and rejected replacing it because it is unfinished. The user has explicitly instructed work to continue on this redesign goal.

## Outcome

Review every Chemistry Lab against the approved Science Atlas benchmarks: A World Inside a Cell, The Simple Pendulum, Inside the Atom, and When Moving Bodies Meet. Rebuild weak experiences into scientifically meaningful, premium interactive learning environments. Preserve original concepts, valid calculations, existing records and review provenance.

## Acceptance for each lab

- Topic-specific audit of the existing experience, including a current visual capture.
- Clear educational aim, prerequisite knowledge and age-appropriate explanation.
- Prominent, legible apparatus or molecular scene, with contextual selection and purposeful interaction.
- Scientifically defensible 2D and applicable 3D representations, not decorative motion.
- Adjustable variables with consistent live observations, units, graphs where useful and stated assumptions.
- At least 60 seconds of meaningful synchronized guided demonstration where applicable; playback, pause, seek and restart function correctly.
- Practical method, editable observations, valid formula substitution or qualitative reasoning, worked calculations where applicable and an exam-style export.
- Numeric checks and actual browser interaction checks of the rebuilt version.
- Desktop, tablet, mobile and classroom/presentation layout checks; no page overflow, clipped controls or illegible labels.
- Honest review status: internal checks are not independent expert or official curriculum certification.

## Execution

Progress through the complete catalogue without routine approval gates. First establish and verify a flagship scene-first temperature comparison, then adapt the reusable workspace to each lab's own scientific purpose. Track redesign separately from legacy implementation. Preserve frozen legacy renderers and model checks; route rebuilt versions explicitly. Push after each 25 completed and verified upgrades, keeping unrelated staged work intact. A global style change does not qualify a lab as redesigned.

`ledger.json` is the per-lab redesign record. Unreviewed or partially implemented upgrades must not be labelled complete.

## Resume instruction

On 13 December 2026 the user explicitly resumed the goal: finish CL-0029, upgrade the next 25 labs, test each and push every 25, continuing until all 270 are completed. The active batch is CL-0030 through CL-0054. The goal service still reports the older objective paused and exposes no resume operation; project execution follows this explicit resume instruction.

## Git publication constraint

The working checkout already contains 146 protected staged blobs and substantial unrelated/legacy uncommitted chemistry preview work. Do not commit the whole working index or publish a ChemistryHub that references omitted untracked legacy modules. At batch publication, use an isolated worktree/branch based on the current published tree, copy the verified studio files and required tracked scientific dependencies, and apply only the batch's route changes against that tree. Build/test that exact tree before pushing. Preserve the original checkout's staged blobs and frozen legacy scientific source hashes throughout. Create worktrees under `/Users/macbookpro/.codex/worktrees/<name>/<repo>` and attach the checkout using the available Desktop attachment tool.

## Current checkpoint — 14 December 2026

First publication: benchmark CL-0029 plus verified CL-0030–0054, pushed as 825fab3 on codex/chemistry-redesign-0029-0054. Current batch is CL-0001–0025. CL-0001–0011 verified; total37/270. CL-0012 rebuilt and undergoing final browser checks; do not count it yet. The next push is due at25 verified in this batch. Development remains in the original checkout/server5182; the attached first-publication worktree/server5183 is an older isolated published tree.

CL-0012 now verified after final build/browser/report checks. Current total38/270; batch00212/25. NextCL-0013.

CL-0013–0014 verified. Current total40/270; batch00214/25. NextCL-0015.

CL-0015 verified. Current total41/270; batch00215/25. NextCL-0016.

CL-0016 verified:42/270; batch00216/25. NextCL-0017 matched water/oil drainage. Final strict allStudio TS,135 experience tests and Vite build19.03s pass. Actual9-trial report audited; full150s guide at1x played unseeked. Active original checkout5182. Continue/push at25verified.

CL-0017 verified:43/270; batch00217/25. NextCL-0018 coloured-water mixing. Full160s guide at1x unseeked plus automatic water/oil outlet inspections,11 actual report states, full3600s manual model run, responsive/native controls pass.142experience tests, strict allStudio TS, Vite39.11s and971/146 preservation guard pass. Push at25verified; active original5182.

CL-0018 verified:44/270; batch00218/25. NextCL-0019 shallow drying. Full160s guide at1x unseeked,12 actual report states byte-audited, five viewer/notebook profiles and2D/3D probes pass.163regression tests, strict allStudio TS and Vite25.10s pass. Report integrity fix applied to affected current-batch studios006–018; all13download audits unchanged and14special regressions pass. Include new trialWorking.ts in publication. Push at25verified; active original5182.

CL-0019 verified:45/270; batch00219/25. NextCL-0020 droplet joining. Full180s guide1x unseeked,14 actual report states byte-audited, five device layouts and native interactions pass. Fixed theatre text compression across all current studios; five profiles show20px paragraph/transport separation and native scrolling works.173regression tests, strict allStudio TS, Vite19.75s and971/146 preservation guard pass. New v19 report uses trialWorking.ts; final download(1).html audited. Push at25verified; active original5182. Browser runtime reset/reconnected once; current bindings lab1,fs,reviewBrowser2,vp; tab1 at019science, temporary smoke closed.

46/270 internally verified; batch00220/25. CL-0021 next. Publish only after25verified.

47/270 internally verified; batch00221/25. CL-0022 next; pushafter25verified.

48/270 internally verified;batch00222/25. CL-0023 next;publishafter25verified.

49/270 internally verified;batch00223/25. CL-0024next;publishafter25verified.

50/270 internally verified;batch00224/25. CL-0025 next;publishafter25verified.

CL-0025 verified:51/270; batch00225/25. 180s guide, full30τ manual run,18actual UI report states byte-audited, all64 projection targets across five widths, native3D and keyboard selection, persistence and clean startup passed.235 tests/strict studio TS/Vite19.65s. Ready for isolated batch publication based on825fab3; preserve original staged index. Next CL-0026–0028 then CL-0055 onward.
