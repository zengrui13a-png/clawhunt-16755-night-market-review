# Per-version / per-scene session reviews

Agents are deterministic strategy bots or a keyboard-driving agent, not
humans; "player evaluation" below is the profile-agent's recorded
experience, anchored [version | session | tick | keyframe | commit].
Commits: v0.1 dbd79e4, v0.2 9067ee3, v0.3 fa97e6d.

## Score matrix (0/1/2, rubric.md)
| dimension | v0.1 | v0.2 | v0.3 | evidence |
|---|---|---|---|---|
| rule readability | 1 | 1 | 2 | HUD shows coins/stock/queue/price; bundle math invisible until BUG-001 |
| input response | 2 | 2 | 2 | decision cadence 250-600 ms, serve busy state on HUD |
| management tension | 1 | 2 | 2 | v0.1 queue head immortal (BUG-002) masked pressure; v0.2 lost rate real |
| numeric balance | 0 | 1 | 1 | premium dominant v0.1; discount still loss-leaning v0.3 |
| retention hooks | 1 | 1 | 1 | daily goal completes tick 1526-2310, then no next hook in-session |
| pay points | 1 | 1 | 1 | expansion bought tick 0 (session-07), payback weak; paywall session-15 |
| ad slot | 0 | 0 | 2 | BUG-004 stacking v0.1/v0.2; v0.3 guard + reward 18 (session-11) |
| tutorial | 1 | 1 | 1 | 3 locked steps complete by ~tick 46-92 in new_user sessions |
| agent credibility | 1 | 1 | 1 | deterministic/keyboard agents labelled non-human; tutorial speed is agent, not human |
| locatability | 2 | 2 | 2 | claims anchored to version/session/tick/keyframe/commit |
| price elasticity | 0 | 1 | 1 | walkaway x10 session-01, x24 session-06; premium still dominant v0.3 |
| promo ROI | 0 | 0 | 1 | new_user/promo median net 57/41/114 by version (balance-analysis.md; payer/promo 73/46/120 in logs) |
| technical stability | 2 | 2 | 2 | drift <=200 ms gate, replay exact (logs/alignment-check.json) |

Launch gate judgement: v0.1 No-Go (ad exploit + immortal queue head +
double discount distort every commercial metric) -> v0.2 Conditional
Go (queue honest, commercial bugs remain) -> v0.3 Go for soft-launch
simulation review, with P2 items in commercialisation.md. This is a
simulated-monetisation judgement, not a real-store launch decision.

## Version x scene score matrix (0/1/2, derived from dimension scores above)
| scene | v0.1 | v0.2 | v0.3 | anchor |
|---|---|---|---|---|
| tutorial | 1 | 1 | 1 | new_user sessions 02/04/06/09/13/14/15, complete tick 46-92 |
| shop/paywall | 1 | 1 | 1 | no v0.1 shop trace (score from code/config + BUG-003 probe); session-07 (v0.2) purchase tick 0; session-15 (v0.3) paywall 0 gems |
| ad slot | 0 | 0 | 2 | session-05 (v0.1) BUG-004 x9 rewards; no v0.2 ad trace (score from BUG-004 dual assertion); session-11 (v0.3) 3 clean rewards |
| core loop/queue | 1 | 2 | 2 | BUG-002 immortal head v0.1; honest lost rate v0.2+ |
| end/retention | 1 | 1 | 1 | daily goal tick 1526-2310, no replacement hook |

## Profile evaluation records (agent, non-human)
| profile | sessions | experience record |
|---|---|---|
| new_user | 02/04/06/09/13/14/15 | tutorial <2s agent time, forced promo spend step 3, first lost tick 425-859, paywall unreachable at 0 gems (15) |
| payer | 01/03/07/12 | expansion tick 0 (07, 60 gems, cap 20->32), payback weak, premium dominant (01/06-class) |
| returning_user | 05/08/10/11 | return gift tick 0 (+40/+6), ad exploit v0.1 (05) vs clean guard v0.3 (11), daily goal tick 2046-2310 |

## Sessions
| session | ver | mode/strategy/profile | label | net | served/lost | key evidence |
|---|---|---|---|---|---|---|
| 01 | v0.1 | strategy/premium/payer s4 | high-score | 475 | 31/11 | walkaway_price x10 from tick 90; premium margin overwhelms elasticity |
| 02 | v0.1 | keyboard/balanced/new s1 | profit | 85 | 30/9 | tutorial_complete tick 91, first lost tick 595 |
| 03 | v0.1 | scripted/discount/payer s22 | breakeven | 11 | 30/10 | price 7 vs cost 7: volume without margin |
| 04 | v0.1 | scripted/discount/new s3 | loss | -54 | 30/9 | tutorial done tick 60, discount economics still sink |
| 05 | v0.1 | strategy/adspam/returning s9 | boundary | 290 | 18/18 | BUG-004: 9 ad rewards, queue hit 8, rep fell to 27 |
| 06 | v0.2 | strategy/premium/new s6 | high-score | 320 | 22/24 | walkaway x24; elasticity bites but premium still wins |
| 07 | v0.2 | scripted/shopper/payer s12 | profit | 115 | 30/9 | shop_purchase tick 0, capacity 20->32 |
| 08 | v0.2 | strategy/discount/returning s30 | breakeven | -1 | 33/3 | return gift claimed tick 0 offsets discount margin |
| 09 | v0.2 | keyboard/discount/new s2 | loss | -81 | 34/7 | highest served, still loss: price, not throughput, is the problem |
| 10 | v0.2 | scripted/promo/returning s3 | boundary | 69 | 30/14 | promo x3 from tick 600, queue hit 8, lost 14 |
| 11 | v0.3 | strategy/adwatcher/returning s3 | high-score | 299 | 30/6 | 3 clean ad rewards (guard works), gift tick 0 |
| 12 | v0.3 | keyboard/balanced/payer s17 | boundary | 184 | 34/10 | keyboard poll delay pushed queue to 8 (target profit, actual boundary) |
| 13 | v0.3 | scripted/discount/new s6 | breakeven | 8 | 30/9 | bundle fix lifts discount from loss to breakeven band |
| 14 | v0.3 | strategy/discount/new s9 | loss | -39 | 33/6 | same profile as 13, seed variance decides the band |
| 15 | v0.3 | scripted/shopper/new s7 | profit | 118 | 30/9 | shop_paywall (0 gems) + tutorial; profit without paying; target boundary slot, actual profit (boundary covered by session-12) |

Per-scene notes: tutorial scene (new_user sessions 02/04/06/09/13/14/15)
completes in under 2 s of sim time for agents — too fast to teach a
human, and step 3 forces a promo spend before the player understands
margin. Shop scene (07 purchase, 15 paywall) triggers at tick 0 before
any pain point exists, so the paywall reads as a wall, not an offer.
Ad scene (05 exploit, 11 clean) is the clearest before/after in the
package. End-of-session scene: daily goal completes mid-session
tick 1526-2310 and nothing replaces it, so the last third has no
retention pull beyond streak.


## Session index (all 15, version/scene anchors)
|session|version|mode|profile|seed|target|actual|
|---|---|---|---|---|---|---|
|session-01|v0.1|strategy-bot|payer|4|high-score|high-score|
|session-02|v0.1|keyboard-agent|new_user|1|profit|profit|
|session-03|v0.1|scripted|payer|22|breakeven|breakeven|
|session-04|v0.1|scripted|new_user|3|loss|loss|
|session-05|v0.1|strategy-bot|returning_user|9|boundary|boundary|
|session-06|v0.2|strategy-bot|new_user|6|high-score|high-score|
|session-07|v0.2|scripted|payer|12|profit|profit|
|session-08|v0.2|strategy-bot|returning_user|30|breakeven|breakeven|
|session-09|v0.2|keyboard-agent|new_user|2|loss|loss|
|session-10|v0.2|scripted|returning_user|3|boundary|boundary|
|session-11|v0.3|strategy-bot|returning_user|3|high-score|high-score|
|session-12|v0.3|keyboard-agent|payer|17|profit|boundary|
|session-13|v0.3|scripted|new_user|6|breakeven|breakeven|
|session-14|v0.3|strategy-bot|new_user|9|loss|loss|
|session-15|v0.3|scripted|new_user|7|boundary|profit|

Keyframe anchors (first/mid/end neighbourhood, full list in manifest):
- session-01 v0.1 commit dbd79e4: session-01-tick1767.png, session-01-tick2292.png, session-01-tick3540.png, session-01-tick60.png
- session-02 v0.1 commit dbd79e4: session-02-tick109.png, session-02-tick1776.png, session-02-tick3546.png, session-02-tick60.png
- session-03 v0.1 commit dbd79e4: session-03-tick1776.png, session-03-tick2328.png, session-03-tick3546.png, session-03-tick60.png
- session-04 v0.1 commit dbd79e4: session-04-tick1773.png, session-04-tick3543.png, session-04-tick60.png, session-04-tick78.png
- session-05 v0.1 commit dbd79e4: session-05-tick1776.png, session-05-tick18.png, session-05-tick3546.png, session-05-tick60.png
- session-06 v0.2 commit 9067ee3: session-06-tick1776.png, session-06-tick3546.png, session-06-tick60.png, session-06-tick67.png
- session-07 v0.2 commit 9067ee3: session-07-tick1776.png, session-07-tick18.png, session-07-tick3546.png, session-07-tick60.png
- session-08 v0.2 commit 9067ee3: session-08-tick1776.png, session-08-tick18.png, session-08-tick3546.png, session-08-tick60.png
- session-09 v0.2 commit 9067ee3: session-09-tick110.png, session-09-tick1767.png, session-09-tick3540.png, session-09-tick60.png
- session-10 v0.2 commit 9067ee3: session-10-tick1776.png, session-10-tick18.png, session-10-tick3543.png, session-10-tick60.png
- session-11 v0.3 commit fa97e6d: session-11-tick1779.png, session-11-tick18.png, session-11-tick3546.png, session-11-tick60.png
- session-12 v0.3 commit fa97e6d: session-12-tick1779.png, session-12-tick2064.png, session-12-tick3546.png, session-12-tick60.png
- session-13 v0.3 commit fa97e6d: session-13-tick1776.png, session-13-tick3546.png, session-13-tick60.png, session-13-tick78.png
- session-14 v0.3 commit fa97e6d: session-14-tick1773.png, session-14-tick3549.png, session-14-tick60.png, session-14-tick64.png
- session-15 v0.3 commit fa97e6d: session-15-tick1776.png, session-15-tick3546.png, session-15-tick60.png, session-15-tick78.png
