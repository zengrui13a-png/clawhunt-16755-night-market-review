# 《夜市上线评审》Night Market Launch Review — Order #07743 (Task #16755) playtest-review package

**全部 15 局与三画像评价均由确定性策略/脚本/键盘 Agent 生成，非真人试玩；商业化（商城/内购/广告/留存）均为 60 秒压缩沙盒模拟，非真实线上项目数据。正式三版以 tag v0.1/v0.2/v0.3 为准，HEAD 含评审后防御修补（见 Status）。session-12 目标 profit 实际 boundary、session-15 目标 boundary 实际 profit，两局目标/实际互换已在 manifest 标注，每版实际五类终局仍全覆盖。**

验收对照：1 材料+结构格式说明→本 README + traces/SCHEMA.md + review/SCHEMA.md；2 工程可运行/轨迹三要素对齐/评审定位版本场景→下方命令 + logs/alignment-check.json + review/；3 可供量→本单 1 套，后续每月 3-4 套（复用录制对齐验证链，每套独立玩法/数值/Bug 集）；4 来源授权→LICENSES.md。订单 #07743 为客户子项编号，Task #16755 为平台任务编号。

Commercialisation-launch playtest review: an original shop-management
game (simulated shop/IAP, rewarded-ad slot with funnel events, tutorial,
retention loop, economy table) evolved v0.1 -> v0.2 -> v0.3, with 15
aligned recorded sessions, per-version/per-scene scored review, three
player-profile evaluations, a commercialisation special review, and
structured bug reports. All monetisation is simulated; no real payment,
ad SDK, account, or user data. Strategy/keyboard agents are not humans
and are labelled as such in every trace header.

## One-command acceptance check
Prerequisites: Node >= 20, `ffmpeg` + `ffprobe` on PATH, python3 for
`npm run serve`, full `git clone` (tags/history required for cross-tag
replay; shallow clones and ZIP downloads do not work).

```
npm ci                  # @playwright/test 1.66.1 exact, lockfile-pinned
npm run verify:traces   # trace gate + bug dual assertions, exit 0 only if all pass
npm test                # sim unit tests
npm run serve           # then open http://localhost:8000/game/index.html
node tools/bug-replay.mjs v0.1 42 balanced new_user
node tools/balance-stats.mjs 20
```

Playable offline (zero external requests): the PlayCanvas 2.25.0 entry
`game/index.html` is both the buyer-facing game and the formal recording
entry — the 15 WebM traces were recorded from this exact page.
Params: `?seed=N&profile=new_user|payer|returning_user&mode=strategy-bot|scripted|keyboard-agent&strategy=balanced`.
Keyboard: S serve, R restock, A simulated ad, P promo, B buy expansion,
G claim return gift, 1/2/3 price 7/10/15.

Status: complete 15-session set recorded 2026-12-31 from the PlayCanvas
entry. Real linear version chain, tags never moved: v0.1 dbd79e4
(prototype, 4 genuine bugs), v0.2 9067ee3 (queue-head patience fix +
balance), v0.3 fa97e6d (bundle/restock/ad fixes + commercial tuning).
HEAD adds post-v0.3 review hardening fixes (see CHANGELOG.md), including three small sim changes (return-gift stock clamp, walkaway sets firstLostTick, restock count floored); `npm run serve`/`npm test` run HEAD sim, while formal traces and bug dual assertions replay against the immutable v0.1/v0.2/v0.3 tags. Do not compare HEAD live behaviour tick-for-tick with recorded traces.
All five outcome labels (profit/loss/breakeven/high-score/boundary)
occur by actualLabel in every version (manifest: session-12 target
profit landed boundary, session-15 target boundary landed profit;
per-version actual coverage stays 5/5); modes 6 strategy-bot / 6 scripted /
3 keyboard-agent; profiles new_user/payer/returning_user all covered.
Measured max marker drift 150 ms (gate <=200 ms), sessions
2.28-2.76 MiB (gate <=6 MiB), `npm test` 14/14, `npm run verify:traces` PASS
(136 pass) + bug-checks PASS (8/8), exit 0
(logs/verify-traces-final.log, logs/alignment-check.json).

## Layout
- `game/` — `src/sim.js` deterministic 60 Hz pure-logic sim (zero
  behaviour switches; bugs are real per-tag code), `index.html`
  PlayCanvas entry + HUD/commercial popups + sync markers,
  `config/v0.1|v0.2|v0.3.json`.
- `docs/` — `design_draft.md`, `economy.md`; `CHANGELOG.md` per version.
- `traces/` — formal `session-01..15.webm/.jsonl`, `keyframes/*.png`,
  `manifest.json`, `SCHEMA.md` (five outcome labels, thresholds).
- `review/` — rubric, session reviews with per-version/per-scene score
  matrix, three-profile evaluation, commercialisation special,
  balance analysis, bug-001..004.
- `tools/` — `record.mjs` (Playwright recordVideo of the PlayCanvas
  entry), `check-drift.mjs` (visual marker decode from WebM frames),
  `verify-traces.mjs`, `bug-checks.mjs` (dual assertions across tags),
  `bug-replay.mjs`, `balance-stats.mjs`.
- `logs/` — verification evidence incl. `alignment-check.json`.
- `vendor/` — PlayCanvas 2.25.0 offline runtime + licence text.
- `LICENSE`, `LICENSES.md`, `THIRD_PARTY_LICENSES.md` — provenance/licences.

### Trace JSONL Schema (summary; full spec in traces/SCHEMA.md)
- header: seq,type,schemaVersion,sessionId,gameVersion,gitCommit,configHash,seed,tickRate,mode,strategy,profile,videoFile,videoOffsetMs,videoTailPaddingMs
- sync/input/event/snapshot/result: seq,type,tick,tMs plus marker/action/event/state/label payloads; snapshots every 60 ticks.
- review/ (full spec review/SCHEMA.md): rubric axes, per-version/per-scene matrix + 3-profile evaluations, commercialisation review, bug-001..004 (commit/scene/repro/expected vs actual/fixed version).
- logs/alignment-check.json: per-session marker + decoded frame timestamps, drift ms, gate pass/fail.

## Alignment definition (two layers, no overclaim)
Logical: JSONL input/event/snapshot share the sim tick clock; the HUD
shows the same tick. Recording: WebM wall-clock vs JSONL sync markers
(white/magenta/cyan full-screen flashes) decoded from actual video
frames; gate total and per-marker drift <= 200 ms, 960x540, <= 6 MiB
per session. Bounded sync error, not literal zero frame offset.

## Supply volume （可供量）
This order: 1 set. Follow-on capacity: 3-4 sets/month of the same
specification, reusing the sim/trace/verify pipeline. Includes 2 rounds
of defect revision. Concurrent same-batch orders are sequenced, +2 days per additional order.

## Licence / provenance
Original work MIT (LICENSE), granted for AI training/evaluation,
rewriting and redistribution per platform terms. Third-party:
PlayCanvas 2.25.0 MIT (vendored, hash in LICENSES.md), Playwright
1.66.1 Apache-2.0 (dev tooling). See LICENSES.md /
THIRD_PARTY_LICENSES.md.
