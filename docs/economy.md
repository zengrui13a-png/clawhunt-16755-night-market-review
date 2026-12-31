# Economy / 数值表 (per-version; config in game/config/)

| parameter | v0.1 | meaning |
|---|---|---|
| session | 3600 ticks @60Hz = 60 s | one shift |
| spawn | every 90 ticks | ~40 arrivals/session before walkaways |
| want | 1-3 items | bundle at 3 |
| patience | 420±150 ticks | 4.5-9.5 s |
| serve time | 105 ticks | 1.75 s busy per serve |
| price / cost | 10 / 7 coins | margin 3/item at default price |
| bundle | 3 items -20% | intended charge 24 at price 10 |
| restock | 5 items = 35 coins | capacity 20 (32 after expansion) |
| promo | 15 coins (v0.3; 20 in v0.1/v0.2) -> 3 customers | expected direct margin ~12 at default price (want uniform 1-3, margins 3/6/3 incl. bundle discount, avg 4/customer, no streak): still negative direct ROI in v0.3, justified only by streak/rep/queue-fill effects |
| rewarded ad (sim) | +15 coins, 3 s watch lock, 20 s cooldown | ~2 serves of opportunity cost |
| expansion (sim IAP) | 60 gems -> +12 capacity | payer starts with 120 gems |
| decor (sim IAP) | 30 gems -> +10 rep, +60 patience | |
| tutorial reward | 10 coins | new_user only |
| daily goal | serve 15 (new_user) / 20 (payer, returning_user) -> 25 coins | once per session |
| return gift | +40 coins, +6 stock | returning_user, claimable |
| streak bonus | streak>=8 -> +20% charge | retention/skill lever |

Sources: serve revenue, ad reward, tutorial/daily/return grants.
Sinks: restock, promo. Gems only sink (shop); no gem source in-session,
which is itself a review finding (no earn-back path for non-payers).

## Per-version changes
| parameter | v0.1 | v0.2 | v0.3 |
|---|---|---|---|
| patience | 420 | 450 | 450 |
| serve ticks | 105 | 96 | 96 |
| promo cost | 20 | 20 | 15 |
| ad reward | 15 | 15 | 18 |
| price elasticity (>12) | 0.12 | 0.18 | 0.18 |
Other tabulated values unchanged across versions unless config JSON says otherwise.
