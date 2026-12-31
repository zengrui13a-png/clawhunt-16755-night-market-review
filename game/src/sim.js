// Night Market Launch Review - deterministic headless sim (v0.3)
// Original shop-management game with a simulated commercialisation layer
// (shop / simulated IAP gems / rewarded-ad slot / tutorial / retention
// loop / economy table). UMD pure logic: no DOM, no Math.random, no
// wall clock. Fixed 60 Hz tick, 3600 ticks = 60 s session. All money and
// stock values are integers; the only float is the bundle discount rate,
// applied with Math.round at charge time, so replays are bit-exact.
// Simulated monetisation only: no real payment, ad SDK, or user data.
(function (root, factory) {
  if (typeof module !== "undefined" && module.exports) module.exports = factory();
  else root.NightMarketSim = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  var TICK_RATE = 60, DURATION_TICKS = 3600;
  var DEFAULTS = {
    durationTicks: DURATION_TICKS, tickRate: TICK_RATE,
    capacity: 20, startCoins: 100, startStock: 8, basePrice: 10,
    costPerUnit: 7, spawnEvery: 90, patience: 450, patienceSpread: 150,
    serveTicks: 96, adCooldown: 1200, adWatchTicks: 180, adReward: 18,
    bundleSize: 3, bundleDiscount: 0.2, promoCost: 15, promoCustomers: 3,
    expansionCostGems: 60, expansionGain: 12, decorCostGems: 30,
    tutorialReward: 10, dailyGoalReward: 25, returnGiftCoins: 40,
    returnGiftStock: 6, streakBonusAt: 8, streakBonusRate: 0.2
  };
  // Opening-save profiles drive genuinely different start state, tutorial
  // flow, shop purchasing power and retention hooks (see design_draft.md).
  var PROFILES = {
    new_user: { startCoins: 100, startStock: 8, gems: 0, rep: 50,
      tutorialStep: 0, dailyGoal: 15, returnGiftPending: false, streakDays: 1 },
    payer: { startCoins: 160, startStock: 12, gems: 120, rep: 60,
      tutorialStep: -1, dailyGoal: 20, returnGiftPending: false, streakDays: 5 },
    returning_user: { startCoins: 80, startStock: 4, gems: 20, rep: 45,
      tutorialStep: -1, dailyGoal: 20, returnGiftPending: true, streakDays: 3 }
  };
  var TUTORIAL_STEPS = ["restock", "serve", "ad_or_promo"];

  function createGame(seed, opts) {
    opts = opts || {};
    var profileName = opts.profile || "new_user";
    var prof = PROFILES[profileName] || PROFILES.new_user;
    var cfg = Object.assign({}, DEFAULTS, opts.cfg || {});
    var rng = mulberry32(seed >>> 0);
    var s = {
      seed: seed, profile: profileName, tick: 0,
      coins: prof.startCoins, startCoins: prof.startCoins,
      stock: prof.startStock, capacity: cfg.capacity, price: cfg.basePrice,
      gems: prof.gems, rep: prof.rep, decorLevel: 0,
      tutorialStep: prof.tutorialStep, dailyGoal: prof.dailyGoal,
      dailyGoalDone: false, returnGiftPending: prof.returnGiftPending,
      streakDays: prof.streakDays,
      queue: [], nextCustomerId: 1, served: 0, lost: 0, revenue: 0,
      restockSpend: 0, promoSpend: 0, adViews: 0, adRewards: 0,
      promos: 0, shopPurchases: 0, paywalls: 0,
      lastAdTick: -1e9, adWatchingUntil: -1, pendingAdRewards: [],
      busyUntil: 0, streak: 0, bestStreak: 0,
      maxQueue: 0, zeroStockTicks: 0, overflowed: false, maxStock: prof.startStock,
      firstLostTick: null, firstServeTick: null, tutorialDoneTick: null,
      events: [], done: false, cfg: cfg
    };
    function ev(type, data) { s.events.push(Object.assign({ tick: s.tick, type: type }, data || {})); }
    function spawn() {
      var want = 1 + Math.floor(rng() * 3);
      var patience = cfg.patience + Math.floor(rng() * cfg.patienceSpread * 2) - cfg.patienceSpread
        + s.decorLevel * 60;
      if (s.price > 12 && rng() < (s.price - 12) * 0.18) {
        s.lost++; if (s.firstLostTick === null) s.firstLostTick = s.tick; ev("walkaway_price", { price: s.price }); return;
      }
      s.queue.push({ id: s.nextCustomerId++, want: want, patience: patience, maxPatience: patience });
      ev("spawn", { want: want, queue: s.queue.length });
    }
    function tutorialAllows(actionType) {
      if (s.tutorialStep < 0) return true;
      if (actionType === "none") return true;
      var need = TUTORIAL_STEPS[s.tutorialStep];
      if (need === "ad_or_promo") return actionType === "ad" || actionType === "promo";
      return actionType === need;
    }
    function tutorialAdvance(actionType) {
      if (s.tutorialStep < 0) return;
      var need = TUTORIAL_STEPS[s.tutorialStep];
      var hit = need === "ad_or_promo"
        ? (actionType === "ad" || actionType === "promo") : actionType === need;
      if (!hit) return;
      ev("tutorial_step", { step: s.tutorialStep, action: actionType });
      s.tutorialStep++;
      if (s.tutorialStep >= TUTORIAL_STEPS.length) {
        s.tutorialStep = -1; s.tutorialDoneTick = s.tick;
        s.coins += cfg.tutorialReward;
        ev("tutorial_complete", { reward: cfg.tutorialReward, coins: s.coins });
      }
    }
    function step(action) {
      if (s.done) return snapshot();
      action = action || { type: "none" };
      if (s.tick % cfg.spawnEvery === 0 && s.tick < cfg.durationTicks) {
        spawn();
        if (s.rep >= 70 && rng() < 0.3) spawn();
      }
      // Simulated rewarded-ad completions pay out on schedule.
      for (var i = s.pendingAdRewards.length - 1; i >= 0; i--) {
        if (s.tick >= s.pendingAdRewards[i]) {
          s.pendingAdRewards.splice(i, 1);
          s.coins += cfg.adReward; s.adRewards++;
          s.lastAdTick = s.tick;
          ev("ad_reward", { reward: cfg.adReward, coins: s.coins, adRewards: s.adRewards });
        }
      }
      if (!tutorialAllows(action.type)) {
        ev("tutorial_lock", { step: s.tutorialStep, blocked: action.type });
      } else if (action.type === "restock") {
        var n = Math.max(0, Math.floor(action.n || 5));
        // BUG-003 fixed in v0.3: clamp to capacity (and affordability),
        // charge only for accepted units; overflow is rejected, not sold.
        var accepted = Math.max(0, Math.min(n, s.capacity - s.stock,
          Math.floor(s.coins / cfg.costPerUnit)));
        if (accepted > 0) {
          var cost = accepted * cfg.costPerUnit;
          s.coins -= cost; s.restockSpend += cost; s.stock += accepted;
          ev("restock", { n: accepted, requested: n, cost: cost,
            stock: s.stock, capacity: s.capacity });
          tutorialAdvance("restock");
        } else if (s.stock >= s.capacity) {
          ev("restock_full", { stock: s.stock, capacity: s.capacity });
        } else ev("restock_fail", { coins: s.coins });
      } else if (action.type === "setPrice") {
        s.price = Math.max(1, Math.min(30, action.price | 0));
        ev("price", { price: s.price });
      } else if (action.type === "serve") {
        var c = s.queue[0];
        if (s.tick < s.adWatchingUntil) {
          ev("serve_blocked_ad", { queue: s.queue.length });
        } else if (c && s.stock >= c.want && s.tick >= s.busyUntil) {
          s.busyUntil = s.tick + cfg.serveTicks;
          var gross = c.want * s.price, charge = gross;
          if (c.want >= cfg.bundleSize) {
            // BUG-001 fixed in v0.3: bundle discount applied exactly once.
            charge = Math.round(gross * (1 - cfg.bundleDiscount));
          }
          if (s.streak >= cfg.streakBonusAt) charge += Math.round(charge * cfg.streakBonusRate);
          s.stock -= c.want; s.coins += charge; s.revenue += charge; s.served++;
          if (s.firstServeTick === null) s.firstServeTick = s.tick;
          s.streak++; s.bestStreak = Math.max(s.bestStreak, s.streak);
          s.rep = Math.min(100, s.rep + 1);
          ev("serve", { want: c.want, charge: charge, gross: gross, queue: s.queue.length - 1 });
          s.queue.shift();
          tutorialAdvance("serve");
          if (!s.dailyGoalDone && s.served >= s.dailyGoal) {
            s.dailyGoalDone = true; s.coins += cfg.dailyGoalReward;
            ev("daily_goal_complete", { goal: s.dailyGoal, reward: cfg.dailyGoalReward, coins: s.coins });
          }
        } else ev("serve_fail", { queue: s.queue.length, stock: s.stock });
      } else if (action.type === "ad") {
        // Simulated rewarded-ad slot (no real ad SDK). Watching locks
        // serving for adWatchTicks: the opportunity cost is real in-sim.
        // BUG-004 fixed in v0.3: re-tapping while watching is rejected
        // (v0.1/v0.2 queued stacked rewards during the watch).
        if (s.tick < s.adWatchingUntil) {
          ev("ad_rejected_watching", { remain: s.adWatchingUntil - s.tick });
        } else if (s.tick - s.lastAdTick >= cfg.adCooldown) {
          s.adViews++;
          s.adWatchingUntil = Math.max(s.adWatchingUntil, s.tick + cfg.adWatchTicks);
          s.pendingAdRewards.push(s.tick + cfg.adWatchTicks);
          ev("ad_impression", { adViews: s.adViews, queue: s.queue.length });
          ev("ad_click", { adViews: s.adViews });
          tutorialAdvance("ad");
        } else ev("ad_cooldown", { remain: cfg.adCooldown - (s.tick - s.lastAdTick) });
      } else if (action.type === "promo") {
        if (s.coins >= cfg.promoCost) {
          s.coins -= cfg.promoCost; s.promoSpend += cfg.promoCost; s.promos++;
          for (var k = 0; k < cfg.promoCustomers; k++) spawn();
          ev("promo", { cost: cfg.promoCost, queue: s.queue.length });
          tutorialAdvance("promo");
        } else ev("promo_fail", { coins: s.coins });
      } else if (action.type === "buy_expansion" || action.type === "buy_decor") {
        // Simulated shop / IAP: gems are a profile endowment, not real money.
        var isExp = action.type === "buy_expansion";
        var price = isExp ? cfg.expansionCostGems : cfg.decorCostGems;
        ev("shop_view", { sku: isExp ? "expansion" : "decor", priceGems: price, gems: s.gems });
        if (s.gems >= price) {
          s.gems -= price; s.shopPurchases++;
          if (isExp) s.capacity += cfg.expansionGain;
          else { s.decorLevel++; s.rep = Math.min(100, s.rep + 10); }
          ev("shop_purchase", { sku: isExp ? "expansion" : "decor", priceGems: price,
            gems: s.gems, capacity: s.capacity, decorLevel: s.decorLevel });
        } else {
          s.paywalls++;
          ev("shop_paywall", { sku: isExp ? "expansion" : "decor", priceGems: price, gems: s.gems });
        }
      } else if (action.type === "claim_return_gift") {
        if (s.returnGiftPending) {
          s.returnGiftPending = false;
          s.coins += cfg.returnGiftCoins; s.stock = Math.min(s.capacity, s.stock + cfg.returnGiftStock);
          ev("return_gift_claimed", { coins: s.coins, stock: s.stock, streakDays: s.streakDays });
        } else ev("return_gift_unavailable", {});
      }
      // Patience decay. BUG-002 fixed in v0.2: the whole queue decays,
      // including the head (v0.1 head was immortal and masked pressure).
      for (var j = 0; j < s.queue.length; j++) s.queue[j].patience--;
      var before = s.queue.length;
      s.queue = s.queue.filter(function (cu) { return cu.patience > 0; });
      var lostNow = before - s.queue.length;
      if (lostNow > 0) {
        s.lost += lostNow; s.streak = 0; s.rep = Math.max(0, s.rep - 2 * lostNow);
        if (s.firstLostTick === null) s.firstLostTick = s.tick;
        ev("lost_patience", { n: lostNow, queue: s.queue.length });
      }
      if (s.queue.length > s.maxQueue) s.maxQueue = s.queue.length;
      if (s.stock === 0) s.zeroStockTicks++;
      if (s.stock > s.capacity) s.overflowed = true;
      if (s.stock > s.maxStock) s.maxStock = s.stock;
      s.tick++;
      if (s.tick >= cfg.durationTicks) {
        s.done = true;
        ev("end", { coins: s.coins, served: s.served, lost: s.lost });
      }
      return snapshot();
    }
    function snapshot(withEvents) {
      return JSON.parse(JSON.stringify({
        seed: s.seed, profile: s.profile, tick: s.tick, coins: s.coins,
        startCoins: s.startCoins, stock: s.stock, capacity: s.capacity,
        price: s.price, gems: s.gems, rep: s.rep, decorLevel: s.decorLevel,
        tutorialStep: s.tutorialStep, dailyGoal: s.dailyGoal,
        dailyGoalDone: s.dailyGoalDone, returnGiftPending: s.returnGiftPending,
        streakDays: s.streakDays, queue: s.queue, served: s.served, lost: s.lost,
        revenue: s.revenue, restockSpend: s.restockSpend, promoSpend: s.promoSpend,
        adViews: s.adViews, adRewards: s.adRewards, promos: s.promos,
        shopPurchases: s.shopPurchases, paywalls: s.paywalls,
        lastAdTick: s.lastAdTick, adWatchingUntil: s.adWatchingUntil,
        busyUntil: s.busyUntil, streak: s.streak, bestStreak: s.bestStreak,
        maxQueue: s.maxQueue, zeroStockTicks: s.zeroStockTicks,
        overflowed: s.overflowed, maxStock: s.maxStock,
        firstLostTick: s.firstLostTick, firstServeTick: s.firstServeTick,
        tutorialDoneTick: s.tutorialDoneTick, done: s.done,
        events: withEvents ? s.events : []
      }));
    }
    return { step: step, snapshot: snapshot, cfg: cfg, state: s };
  }

  // Five operating-outcome labels, thresholds fixed in traces/SCHEMA.md.
  // Boundary takes precedence: it marks a limit state, not a profit band.
  function classify(snap) {
    var net = snap.coins - snap.startCoins;
    if (snap.overflowed || snap.maxQueue >= 8 || snap.zeroStockTicks >= 600) return "boundary";
    if (net >= 200) return "high-score";
    if (net > 15) return "profit";
    if (net >= -15) return "breakeven";
    return "loss";
  }
  function resultOf(snap) {
    return {
      label: classify(snap), netProfit: snap.coins - snap.startCoins,
      coins: snap.coins, served: snap.served, lost: snap.lost,
      revenue: snap.revenue, adViews: snap.adViews, adRewards: snap.adRewards,
      promos: snap.promos, shopPurchases: snap.shopPurchases,
      paywalls: snap.paywalls, maxQueue: snap.maxQueue, maxStock: snap.maxStock,
      overflowed: snap.overflowed, zeroStockTicks: snap.zeroStockTicks,
      bestStreak: snap.bestStreak, rep: snap.rep, stock: snap.stock,
      capacity: snap.capacity, gems: snap.gems, dailyGoalDone: snap.dailyGoalDone
    };
  }

  // Deterministic strategy agents (NOT humans; labelled as such in traces).
  // Humanised decision cadence: one decision every 15-36 ticks (250-600 ms)
  // from a seeded RNG, popup dwell is inherent in adWatchTicks/tutorial.
  function createPolicy(name, seed, opts) {
    opts = opts || {};
    var rng = mulberry32((seed ^ 0x51ab) >>> 0);
    var nextDecision = 0, priced = false, shopped = false;
    function decide(snap) {
      if (snap.tick < nextDecision) return { type: "none" };
      var interval = opts.fixedInterval ? opts.fixedInterval
        : name === "passive" ? 90 + Math.floor(rng() * 60)
        : 15 + Math.floor(rng() * 21);
      nextDecision = snap.tick + interval;
      var q = snap.queue.length;
      var headWant = q ? snap.queue[0].want : 0;
      if (snap.returnGiftPending) return { type: "claim_return_gift" };
      if (snap.tutorialStep === 0) return { type: "restock", n: 5 };
      if (snap.tutorialStep === 1 && q && snap.stock >= headWant) return { type: "serve" };
      if (snap.tutorialStep === 2) return { type: "promo" };
      if (name === "idle") return { type: "none" };
      if (name === "adspam") {
        if (snap.tick < 1500) return { type: "ad" };
        if (q && snap.stock >= headWant) return { type: "serve" };
        if (snap.stock < 6) return { type: "restock", n: 5 };
        return { type: "none" };
      }
      if (name === "hoarder") {
        if (snap.tick < 600 && snap.coins >= 70) return { type: "restock", n: 10 };
        if (q && snap.stock >= headWant) return { type: "serve" };
        return { type: "none" };
      }
      if (!priced && (name === "premium" || name === "discount")) {
        priced = true;
        return { type: "setPrice", price: name === "premium" ? 15 : 7 };
      }
      if (!shopped && name === "shopper") {
        shopped = true;
        return { type: "buy_expansion" };
      }
      if (name === "passive") {
        if (q && snap.stock >= headWant && rng() < 0.7) return { type: "serve" };
        return { type: "none" };
      }
      // Shared competent core; variants differ in price/promo/ad/shop use.
      if (snap.stock < (name === "shopper" ? 12 : 6) && snap.coins >= 35)
        return { type: "restock", n: name === "shopper" ? 10 : 5 };
      if (name === "promo" && q < 5 && snap.coins >= 50 && snap.tick % 600 < 30) return { type: "promo" };
      if (q && snap.stock >= headWant && snap.tick >= snap.busyUntil
          && snap.tick >= snap.adWatchingUntil) return { type: "serve" };
      if (name === "adwatcher" && q <= 4
          && snap.tick - snap.lastAdTick >= 1200 && snap.tick >= snap.adWatchingUntil) return { type: "ad" };
      if (name === "balanced" && q <= 2
          && snap.tick - snap.lastAdTick >= 1200 && snap.tick >= snap.adWatchingUntil
          && snap.coins < 90) return { type: "ad" };
      if (name === "balanced" && q === 0 && snap.coins >= 60) return { type: "promo" };
      if (q && snap.stock < headWant && snap.coins >= 35) return { type: "restock", n: 5 };
      return { type: "none" };
    }
    return decide;
  }
  var POLICIES = ["balanced", "premium", "discount", "promo", "passive",
    "shopper", "adwatcher", "adspam", "hoarder", "idle"];

  function runSession(seed, policyName, profile) {
    var g = createGame(seed, { profile: profile });
    var policy = createPolicy(policyName || "balanced", seed);
    var snap = g.snapshot(), inputs = [];
    while (!snap.done) {
      var action = policy(snap);
      if (action.type !== "none") inputs.push({ tick: snap.tick, action: action });
      snap = g.step(action);
    }
    snap = g.snapshot(true);
    return { snapshot: snap, result: resultOf(snap), inputs: inputs };
  }
  return {
    createGame: createGame, runSession: runSession, createPolicy: createPolicy,
    classify: classify, resultOf: resultOf, mulberry32: mulberry32,
    DEFAULTS: DEFAULTS, PROFILES: PROFILES, POLICIES: POLICIES,
    TICK_RATE: TICK_RATE, DURATION_TICKS: DURATION_TICKS, VERSION: "v0.3"
  };
});
