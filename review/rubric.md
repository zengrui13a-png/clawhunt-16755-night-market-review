# Review rubric (0/1/2 per item, evidence = session/tick/keyframe)

Scoring thresholds: 2 = clearly met with trace/log evidence and no open
P2 on that dimension; 1 = partially met, or met with an open P2 / negative
direct ROI / unit-test-only evidence; 0 = not met or exploit/broken in
traces. Dimensions scored from unit tests only (serve_blocked_ad,
tutorial_lock: 0 occurrences in formal traces) are capped at 1 for the
trace-evidence claim. Go/No-Go in CHANGELOG is a simulated-soft-launch
judgement, not a real-store launch decision.

General: rule readability, input response, management tension
(queue/stock-out trade-offs), numeric balance (price/restock/promo),
agent credibility, technical stability (drift/replay), locatability
(version/scene/tick on every claim).

Commercialisation special:
| dimension | what is checked | evidence |
|---|---|---|
| retention hooks | streak/rep/daily-goal/return-gift drive another session (in-session proxies only; cross-day labelled inference) | daily_goal_complete tick, streak distribution |
| pay points | coin/gem sources vs sinks, expansion payback, paywall timing vs pain point | shop_view/purchase/paywall events, capacity use |
| ad slot | timing x reward x disruption: watch lock opportunity cost vs +15 (v0.1/v0.2) / +18 (v0.3), queue length at impression | ad_impression queue field, serve_blocked_ad during ad watch (unit-tested only, 0 occurrences in the 15 formal traces; serve_fail = unqueued/out-of-stock), ad_reward/revenue |
| tutorial | steps, lock friction, time-to-first-serve (TTFV), first frustration point | tutorial_step ticks, firstServeTick/firstLostTick |
| price elasticity | premium margin vs walkaways/lost | walkaway_price count, premium vs balanced net |
| promo ROI | 20 coins (v0.1/v0.2) / 15 (v0.3) for 3 customers vs realised margin | promo events, served/revenue delta |

0 = not met, 1 = partial, 2 = clearly met. 15 sessions support
qualitative conclusions; they do not prove retention or payer rates.
