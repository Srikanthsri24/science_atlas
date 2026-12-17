# Required batch005 application-shell correction

An already open preview tab retained the earlier ChemistryHub lazy-import mapping after a rebuild removed the old CL0116 chunk. Navigating to that lab rejected the import and previously blanked the entire app. A fresh reload recovers it.

Added ChemistryPageBoundary.tsx and chemistryPageBoundary.css. It catches rejected lab imports and other render failures within Chemistry, keeps the surrounding application usable, offers Reload lab and Chemistry Labs actions, focuses its heading, and resets on class/lab identity changes. Healthy rendering adds no DOM wrapper.

Publication must not copy the dirty whole ChemistryHub. Apply three explicit changes to the isolated published tree: import ChemistryPageBoundary; rename its existing default ChemistryHub function to ChemistryHubContent while retaining that tree’s own props/body; append the small default wrapper using Parameters<typeof ChemistryHubContent>[0] and resetKey from labId/classId. Copy the two new boundary files. Apply the verified batch route aliases separately.

Production failure injection on an isolated static copy/port5189 passed; evidence is app-shell-recovery-test.json. The missing lazy chunk produced a recoverable company card while preserving the sidebar; 390px mobile had no page overflow; catalogue navigation and restored-chunk reload recovered the lab.
