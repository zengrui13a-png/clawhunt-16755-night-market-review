# Cross-version balance analysis

Same-seed batch (seeds 1-20, tools/balance-stats.mjs, full data in
logs/balance-stats.json). Medians:

| combo | v0.1 net/lostRate | v0.2 net/lostRate | v0.3 net/lostRate |
|---|---|---|---|
| new_user/balanced | 105 / .205 | 109 / .154 | 166 / .154 |
| new_user/premium | 401 / .378 | 277 / .535 | 344 / .535 |
| new_user/discount | -38 / .205 | -49 / .154 | -5 / .154 |
| new_user/promo | 57 / .311 | 41 / .327 | 114 / .327 |
| payer/shopper | 98 / .262 | 101 / .233 | 160 / .233 |
| payer/promo | 73 / .318 | 46 / .358 | 120 / .358 |
| returning/adwatcher | 208 / .200 | 221 / .189 | 271 / .189 |

Attribution:
- v0.1->v0.2 (BUG-002 fix + serve 105->96, patience 420->450,
  elasticity .12->.18): balanced lost rate .205->.154 and served
  31->33 — the compensation slightly overpaid for the honest queue.
  Premium net 401->277 with lost rate .378->.535: elasticity worked,
  premium remains the best strategy but now visibly trades volume.
- v0.2->v0.3 (BUG-001/003/004 fixes, promo 20->15, ad 15->18): every
  combo gains +44 to +73 net (promo/adwatcher also gain from promo/ad parameter changes), almost entirely the bundle-discount fix
  (bundle serves were underpaid 19 vs 24). Discount moves from
  loss-leaning (-49) to breakeven-leaning (-5). Promo combo 41->114:
  cheaper promo plus bundle fix; promo sessions still hit boundary
  queue 8 in 18/20 seeds — promo creates pressure faster than serve
  capacity clears it. Adwatcher 221->271 with adRewards median 3 in
  all versions for the honest policy (the exploit needed deliberate
  re-tapping, session-05).
- Overflow: payer/shopper overflowRate is 0 in the batch because
  expansion raises capacity first; overflow was a new_user/shopper phenomenon (logs/balance-stats.json, not in the 6-row table above: overflowRate 0.90 v0.1 / 0.95 v0.2 / 0 v0.3) and is gone in v0.3 by clamp.

Remaining imbalance: premium (344) is ~2x balanced (166) in v0.3;
discount is a trap strategy; expansion payback is weak because
capacity rarely binds. These are P2 tuning items, not launch blockers
for a simulation review package.
