# Review data schema

Every review claim anchors to [version | session | tick/tMs |
keyframe | commit | scene]. Per-version rubric scores (13 dimensions, review/rubric.md) live in
the Score matrix of review/session-reviews.md; per-session metrics
(session, version, mode/strategy/profile, label, net, served/lost,
key evidence) live in its Sessions tables; bug reports are
review/bug-NNN.md with discovery version, repro command, expected vs
actual, and the fixing tag. Commercialisation analysis:
review/commercialisation.md; cross-version balance:
review/balance-analysis.md (same-seed batch via tools/balance-stats.mjs).
