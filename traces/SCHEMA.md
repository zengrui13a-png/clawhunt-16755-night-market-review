# Trace schema

15 formal sessions `session-01..15` (5 per version v0.1/v0.2/v0.3),
each `<id>.webm` (960x540, <=6 MiB, Playwright recordVideo of the
PlayCanvas entry `game/index.html`) + `<id>.jsonl` on one unified clock:
`seq` strictly increasing, `tick`/`tMs` non-decreasing, tMs = tick*1000/60.

JSONL record types:
- `header`: schemaVersion, sessionId, gameVersion, gitCommit, configHash,
  seed, tickRate=60, mode (strategy-bot|scripted|keyboard-agent),
  strategy, profile (new_user|payer|returning_user), videoFile, videoOffsetMs (measured match-start video ms), videoTailPaddingMs, renderer, note.
  Strategy agents are deterministic bots; keyboard-agent is an agent
  driving real key events. Neither is a human player.
- `sync` x3: match-start (tick 0, white flash), midpoint (tick 1800,
  magenta), match-end (tick 3600, cyan). Drift is decoded from the WebM
  frames by tools/check-drift.mjs; gate <=200 ms per marker and total.
- `input`: {tick, tMs, action:{type, n?, price?}} for every non-idle
  applied action. Replaying header seed+profile+inputs through the
  tagged sim reproduces the result exactly (verify:traces checks this).
- `event`: sim events incl. commercialisation funnel — spawn, serve,
  restock, price, promo, lost_patience (n = customers lost that tick;
  funnel counts sum n), walkaway_price, serve_fail, ad_impression,
  ad_click, ad_reward, ad_cooldown, shop_view, shop_purchase,
  shop_paywall, tutorial_step, tutorial_complete,
  return_gift_claimed, daily_goal_complete, end. This is the complete
  event set occurring in the 15 formal traces; the sim can also emit
  tutorial_lock and serve_blocked_ad (unit-tested, absent from traces).
- `snapshot` every 60 ticks: coins/stock/queue/served/lost/rep/gems.
- `result`: label, netProfit, coins, served, lost, revenue, adViews,
  adRewards, promos, shopPurchases, paywalls, maxQueue, maxStock,
  overflowed, zeroStockTicks, bestStreak, rep, stock, capacity, gems,
  dailyGoalDone.

Outcome labels (net = end coins - profile start coins; boundary first):
boundary = stock overflowed capacity OR maxQueue >= 8 OR zero-stock
>= 600 ticks; high-score net >= 200; profit net > 15; breakeven
-15 <= net <= 15; loss net < -15. All five labels occur in every version
(actual, not just target slots).

`manifest.json`: 15 slots with session/version/mode/strategy/profile/
seed/targetLabel/actualLabel/status/keyframes. Keyframes in
`keyframes/<id>-tick<N>.png`: start/mid/end neighbourhood plus the first
commercialisation event (ad/shop/tutorial/gift/daily-goal) when present.
Smoke recordings under `traces/smoke/` are gitignored and are not formal
history.
