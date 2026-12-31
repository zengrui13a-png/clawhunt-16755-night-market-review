# Review data schema

Every review claim anchors to [version | session | tick/tMs |
keyframe | commit | scene]. Machine-readable per-session scores live in
review/session-reviews.md tables (session, version, profile, mode,
label, net, served/lost, rubric scores); bug reports are
review/bug-NNN.md with discovery version, repro command, expected vs
actual, and the fixing tag. Commercialisation analysis:
review/commercialisation.md; cross-version balance:
review/balance-analysis.md (same-seed batch via tools/balance-stats.mjs).
