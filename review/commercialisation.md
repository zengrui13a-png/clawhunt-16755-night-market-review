# Commercialisation special review （商业化专项）

Simulation boundary statement: shop gems, the rewarded-ad slot and all
retention grants are in-sim simulations with profile endowments. No
real payment, ad SDK, account or user data exists in this package.
Metrics below map to launch-review questions (pay-point timing, ad
disruption, tutorial friction, retention hooks) but are not real
conversion, ARPDAU or D1 retention measurements.

## Three player profiles
- New user (sessions 02/04/06/09/13/14/15): tutorial 3 locked steps
  complete by tick 46-92 (TTFV: first serve inside step 2, <2 s for an
  agent; a human would need dwell time the current flow does not
  enforce). First frustration (first lost_patience) lands tick
  425-859 (firstLostTick in tagged traces counts lost_patience only; HEAD post-v0.3 also sets it on walkaway, so HEAD first-lost can be earlier). The forced promo in tutorial step 3 spends 15-20 coins
  before margin is understood — P2: make step 3 "open the shop/ad
  panel" instead of spending. New users hit the expansion paywall with
  0 gems and no earn-back path (session-15): the shop is visible but
  unreachable, which reads as a dead button.
- Payer (01/03/07/12): expansion bought at tick 0 (session-07,
  60 gems, capacity 20->32). Payback is weak: capacity rarely binds for
  a balanced player (maxStock well under 20), so the purchase is
  insurance, not power; cross-profile payer/shopper vs new_user/balanced median net gap is small (-7/-8/-6, profile-confounded)
  (balance-analysis.md). Pay point is mistimed — it fires before the
  stock-out pain it solves. P2: surface the offer at the first
  restock_full event (proposed) / stock-out, and give decor a visible effect (patience
  +60 is invisible on screen).
- Returning user (05/08/10/11): return gift (+40 coins, +6 stock,
  claimed tick 0) roughly cancels a discount strategy's margin loss
  (session-08 breakeven -1) and lifts adwatcher to high-score
  (session-11). It is generous relative to a 60 s economy (40 coins =
  ~40% of new-user start). Daily goal completes at tick 1526-2094 for new_user (serve 15)
  and tick 2046-2310 for payer/returning_user (serve 20); after that the streak counter is the only hook.
  Cross-day streak value cannot be validated in-session — labelled
  inference, not measured retention.

## Ad slot: timing x reward x disruption
v0.1/v0.2 BUG-004 made the slot an exploit: session-05 stacked 9
rewards (+135 coins) while serving was locked, queue hit the boundary
8 and rep collapsed to 27 — the funnel events (ad_impression x9 from
tick 28, ad_reward x9) make the abuse auditable in JSONL. v0.3 guard +
reward 15->18: session-11 took 3 clean rewards (+54, ~9% of revenue
600) with lost only 6. Watch lock (180 ticks) costs roughly 2 serves
(~8 coins expected margin at default price: want uniform 1-3, margins 3/6/3 incl. bundle discount, avg 4/serve, no streak), so +18 is positive when
queue <= 4 and negative under queue pressure; the adwatcher policy's
queue<=4 gate is the right suppression rule to productise
("queue >= 5: hide non-initiated ad prompts").

## Pay points and economy sinks/sources
Sources: serve revenue (dominant), ad +18, tutorial +10, daily +25,
return +40. Sinks: restock 7/item, promo 15 (v0.3; was 20 and
negative-ROI, and still direct-negative in v0.3: 3 customers x avg margin 4 (want uniform 1-3, margins 3/6/3 incl. bundle discount, no streak) = 12 < 15; v0.1/v0.2 double discount made it 3 x 2.33 = 7 < 20. Promo pays only via streak/rep/queue-fill, not direct margin — P2: cut to 10 or add a 4th customer). Gems only
sink: 120-gem payer can buy expansion+decor (90) with 30 left over and
no further use; non-payers earn zero gems. That asymmetry is the
biggest commercial-design gap in the package: no earn-back loop means
the shop cannot convert free players, only tax endowed ones.

## Retention hooks
Streak bonus (>=8 serves, +20% charge) rewards competence and shows in
bestStreak 8-25 across sessions; rep >= 70 bonus spawns compound a
lead. Both are in-session loops. Daily goal + return gift + streak
days are the cross-session story, but with 60 s sessions they are
design intent, not evidence. P2: second daily goal tier after the
first completes, so the final third of a session keeps a target.

## P2 list for a real soft-launch candidate
1. Gem earn-back (daily goal pays gems, ad choice coin-or-gem).
2. Shop offer triggered by stock-out pain, not tick 0.
3. Tutorial step 3 without forced spend; human dwell pacing.
4. Ad prompt suppression at queue >= 5.
5. Premium price still dominant (v0.2 session-06 net 320 with 24 walkaways; v0.3 premium median net 344, balance-analysis.md):
   elasticity or rep penalty needs another pass before live pricing.
