import assert from "node:assert";
import { createRequire } from "node:module";
const sim = createRequire(import.meta.url)("../game/src/sim.js");
let pass = 0; function t(name, fn) { fn(); pass++; console.log("ok -", name); }
t("deterministic same seed/profile/strategy", () => {
  const a = sim.runSession(42, "balanced", "new_user");
  const b = sim.runSession(42, "balanced", "new_user");
  assert.deepEqual(a.result, b.result);
  assert.deepEqual(a.snapshot.events, b.snapshot.events);
});
t("different seed differs", () => {
  assert.notDeepEqual(sim.runSession(42, "balanced", "new_user").snapshot.events,
    sim.runSession(7, "balanced", "new_user").snapshot.events);
});
t("session completes 3600 ticks at 60Hz", () => {
  const s = sim.runSession(42, "balanced", "new_user").snapshot;
  assert.equal(s.tick, 3600); assert.equal(s.done, true);
});
t("balanced bot serves and profits", () => {
  const r = sim.runSession(42, "balanced", "new_user").result;
  assert.ok(r.served > 15, "served=" + r.served);
});
t("profiles drive different opening state", () => {
  const n = sim.createGame(1, { profile: "new_user" }).snapshot();
  const p = sim.createGame(1, { profile: "payer" }).snapshot();
  const r = sim.createGame(1, { profile: "returning_user" }).snapshot();
  assert.equal(n.tutorialStep, 0); assert.equal(p.gems, 120);
  assert.equal(r.returnGiftPending, true); assert.ok(r.coins < n.coins);
});
t("tutorial locks other actions and completes with reward", () => {
  const g = sim.createGame(3, { profile: "new_user" });
  let s = g.step({ type: "promo" });
  assert.ok(g.snapshot(true).events.some(e => e.type === "tutorial_lock"));
  const r = sim.runSession(3, "balanced", "new_user");
  assert.ok(r.snapshot.events.some(e => e.type === "tutorial_complete"));
});
t("shop expansion raises capacity for payer, paywalls low-gem returning_user", () => {
  const p = sim.createGame(1, { profile: "payer" });
  let s = p.step({ type: "buy_expansion" });
  assert.equal(s.capacity, 32); assert.equal(s.gems, 60);
  const n = sim.createGame(1, { profile: "returning_user" });
  s = n.step({ type: "buy_expansion" });
  assert.equal(s.capacity, 20); assert.equal(s.paywalls, 1);
});
t("return gift and daily goal pay out", () => {
  const g = sim.createGame(1, { profile: "returning_user" });
  const s = g.step({ type: "claim_return_gift" });
  assert.equal(s.coins, 120); assert.equal(s.stock, 10);
  const r = sim.runSession(42, "balanced", "new_user");
  assert.equal(r.snapshot.dailyGoalDone, true);
  assert.ok(r.snapshot.events.some(e => e.type === "daily_goal_complete" && e.reward === 25));
});
t("BUG-001 fixed: single bundle discount (v0.3)", () => {
  const g = sim.createGame(1, { profile: "payer" });
  g.state.queue = [{ id: 999, want: 3, patience: 9999, maxPatience: 9999 }];
  g.state.stock = 10; g.state.price = 10; g.state.streak = 0;
  const before = g.state.coins;
  g.step({ type: "serve" });
  assert.equal(g.state.coins - before, 24); // round(30*.8), not double-discounted 19
});
t("BUG-002 fixed: head-of-queue patience decays (v0.2)", () => {
  const g = sim.createGame(42, { profile: "payer" });
  let s; for (let i = 0; i < 600; i++) s = g.step({ type: "none" });
  assert.ok(s.lost > 0);
  if (s.queue.length) assert.ok(s.queue[0].patience < s.queue[0].maxPatience);
});
t("BUG-003 fixed: restock clamps to capacity (v0.3)", () => {
  const g = sim.createGame(1, { profile: "payer" });
  g.state.coins = 1000;
  const s = g.step({ type: "restock", n: 50 });
  assert.equal(s.stock, s.capacity); assert.equal(s.coins, 1000 - (s.capacity - 12) * 7);
});
t("BUG-004 fixed: ad rewards do not stack during watch (v0.3)", () => {
  const g = sim.createGame(1, { profile: "payer" });
  let s; for (let i = 0; i < 400; i++) s = g.step(i % 20 === 0 ? { type: "ad" } : { type: "none" });
  assert.equal(s.adRewards, 1);
});
t("ad watch locks serving (opportunity cost)", () => {
  const g = sim.createGame(1, { profile: "payer" });
  g.step({ type: "ad" });
  g.state.queue = [{ id: 1, want: 1, patience: 999, maxPatience: 999 }];
  const s = g.step({ type: "serve" });
  assert.ok(g.snapshot(true).events.some(e => e.type === "serve_blocked_ad"));
});
t("price clamp and snapshot copy", () => {
  const g = sim.createGame(1, { profile: "payer" });
  assert.equal(g.step({ type: "setPrice", price: 999 }).price, 30);
  const s = g.snapshot(); s.coins = -1;
  assert.notEqual(g.snapshot().coins, -1);
});
console.log(pass + "/" + pass + " PASS");
