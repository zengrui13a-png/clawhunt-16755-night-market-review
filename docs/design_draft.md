# 《夜市上线评审》设计草案 (design draft)

Original shop-management game built for a commercialisation-launch
playtest review. One 60 s session = one night-market shift at a fixed
60 Hz tick (3600 ticks). The player serves a queue, restocks, sets price,
runs promos, and meets the simulated commercialisation layer. There is
no real payment, ad SDK, account, or user data anywhere in this package;
every monetisation surface is an in-sim simulation, labelled as such in
the HUD, popups, traces and review.

## Core loop
Customer spawns every 90 ticks wanting 1-3 items, patience 420±150 ticks.
Serve head of queue (105-tick serve time), restock at 7 coins/item, sell
at a player-set price (default 10, 3-item bundle -20%), promo buys 3
customers for 20 coins. Reputation rises per serve, falls per walk-out;
rep >= 70 adds bonus spawns. Serve streak >= 8 adds a +20% charge bonus.
Price above 12 makes some arrivals walk away (elasticity), so premium
pricing trades volume for margin.

## Commercialisation systems (all simulated, all wired into sim state)
- Shop / simulated IAP: gems are a profile endowment, not money.
  Expansion (+12 capacity) costs 60 gems; decor (+10 rep, +60 patience
  for new arrivals) costs 30 gems. Insufficient gems emit a
  `shop_paywall` funnel event; purchases change capacity/rep for real.
- Rewarded-ad slot: watching locks serving for 180 ticks (3 s), then
  pays +15 coins; 1200-tick (20 s) cooldown. Funnel events
  `ad_impression` / `ad_click` / `ad_reward` / `ad_cooldown` are in the
  JSONL with queue length at impression, so timing-vs-disruption can be
  reviewed from data.
- Tutorial (new_user): 3 locked steps (restock -> serve -> promo/ad),
  other actions rejected with `tutorial_lock`; completion pays 10 coins.
- Retention loop: daily goal (serve 15 new_user / 20 payer, returning_user) pays 25 coins once;
  returning_user starts with a claimable return gift (+40 coins, +6
  stock) and a 3-day streak; streak/rep are the in-session proxies.
  Cross-day retention cannot be measured in 60 s sessions and the
  review says so instead of inventing a D1 number.
- Opening-save profiles drive different start state: `new_user`
  (100 coins, 8 stock, 0 gems, tutorial on), `payer` (160/12, 120 gems,
  rep 60), `returning_user` (80/4, 20 gems, gift pending, rep 45).

## Economy table
See docs/economy.md. Outcome labels (traces/SCHEMA.md): boundary >
high-score (net >= 200) > profit (net > 15) > breakeven (-15..15) >
loss (net < -15), net = end coins - profile start coins.

## Version plan
v0.1 prototype with four genuine bugs (bundle double discount, immortal
queue head, restock overflow, ad reward stacking). v0.2 fixes queue-head
patience + balance (serve time, price elasticity). v0.3 fixes the other
three bugs + commercial tuning (promo/ad). Tags are linear and never
rewritten; traces for a version are recorded from that tagged code.
