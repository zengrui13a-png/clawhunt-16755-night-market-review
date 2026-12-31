# Changelog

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
