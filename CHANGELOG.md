# Changelog

## post-v0.3 review fixes (HEAD, tags unchanged)
Return-gift stock clamped to capacity; walkaway sets firstLostTick;
restock count floored to integer. Review hardening: verify/drift/
replay gates, doc alignment (daily-goal profile wording, session-12/15
target/actual label notes). Formal traces replay via tagged sim.

## v0.3 — commercialisation bug fixes + tuning
BUG-001 fixed: bundle discount applied exactly once (24, not 19, on a
30-coin bundle). BUG-003 fixed: restock clamps to capacity and charges
only for accepted units. BUG-004 fixed: re-tapping the ad slot while
watching is rejected instead of stacking rewards. Commercial tuning
from review: promo 20 -> 15 coins (direct margin ~12 at default price incl. bundle discount: still direct-negative, see commercialisation.md),
ad reward 15 -> 18 (watch lock costs ~2 serves).

## v0.2 — patience fix + balance
BUG-002 fixed: whole queue patience decays including the head.
Balance from v0.1 review: serve time 105 -> 96 ticks and patience
420 -> 450 to offset the harder queue; price elasticity strengthened
(0.12 -> 0.18 walkaway chance per coin above 12) because premium
pricing was a dominant strategy in v0.1 traces. BUG-001/003/004 remain.

## v0.1 — prototype
PlayCanvas 2.25.0 offline entry rendering the deterministic 60 Hz sim;
three opening-save profiles; simulated shop/IAP, rewarded-ad slot,
tutorial lock-flow, daily goal and return gift wired into sim state.
Known genuine bugs (found in review, kept in this tag): BUG-001 bundle
discount applied twice, BUG-002 queue-head patience never decays,
BUG-003 restock ignores capacity, BUG-004 ad rewards stack while watching.
