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

## Current checkpoint

101/270 labs internally verified: CL-0001–CL-0101. Publish batch004,then CL-0102 is next;169 remain. This verification does not claim independent expert or official curriculum approval.

Published batches:825fab3 (benchmark29 plus30–54),3d72544 (1–25),and2f19f97 (26–28 plus55–76). Batch00325/25verified,pushed and remote SHA confirmed. Last published branch:codex/chemistry-redesign-batch-003. Batch004 covers77–101;25/25verified(77–101),publish now. Keep the original staged index intact;publish the next isolated worktree based on2f19f97.

Current checks:820 regression tests, strict studio TypeScript, latest original Vite47.74s;last publication Vite34.48s;971 frozen source hash slots and146 original staged blobs preserved. CL0058 has two210s guide passes, full120s manual run and30-state audited practical report. Receipts live in each lab directory; RESUME.md retains detailed history and current execution state.

Development server:http://127.0.0.1:5182/ in the original science_atlas_360 checkout. Published comparison servers5183/5184 are older isolated trees. Continue the entire270-lab goal without routine approval gates.
