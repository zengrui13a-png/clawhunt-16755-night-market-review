// Dual-assertion bug checks across tagged versions (real code, no switches).
// BUG-001 bundle discount double-applied: present v0.1+v0.2, fixed v0.3.
// BUG-002 head-of-queue patience immortal: present v0.1, fixed v0.2.
// BUG-003 restock overflow beyond capacity: present v0.1+v0.2, fixed v0.3
//         (clamp + charge only for accepted units).
// BUG-004 rewarded-ad reward stacking during watch (commercialisation):
//         present v0.1+v0.2, fixed v0.3 (watching guard).
// Exit 0 only if every assertion holds. Full clone required (tags).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
function loadSim(tag) {
  const tmp = mkdtempSync(join(tmpdir(), 'night-market-bug-'));
  try {
    const tar = execFileSync('git', ['archive', tag], { cwd: root, maxBuffer: 256 * 1024 * 1024 });
    execFileSync('tar', ['-x', '-C', tmp], { input: tar });
    return require(join(tmp, 'game/src/sim.js'));
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}
function bundleCharge(sim) {
  const g = sim.createGame(1, { profile: 'payer' });
  g.state.queue = [{ id: 999, want: 3, patience: 9999, maxPatience: 9999 }];
  g.state.stock = 10; g.state.price = 10; g.state.streak = 0;
  const before = g.state.coins;
  g.step({ type: 'serve' });
  return g.state.coins - before;
}
function headPatience(sim) {
  const g = sim.createGame(42, { profile: 'payer' });
  let snap;
  for (let i = 0; i < 600; i++) snap = g.step({ type: 'none' });
  const head = snap.queue[0];
  return { queue: snap.queue.length, headPatience: head ? head.patience : null,
    headMax: head ? head.maxPatience : null, lost: snap.lost };
}
function overflow(sim) {
  const g = sim.createGame(1, { profile: 'payer' });
  g.state.coins = 1000;
  const snap = g.step({ type: 'restock', n: 50 });
  return { stock: snap.stock, capacity: snap.capacity, coins: snap.coins };
}
function adStack(sim) {
  const g = sim.createGame(1, { profile: 'payer' });
  let snap;
  for (let i = 0; i < 400; i++) snap = g.step(i % 20 === 0 ? { type: 'ad' } : { type: 'none' });
  return { adViews: snap.adViews, adRewards: snap.adRewards };
}
const v1 = loadSim('v0.1'), v2 = loadSim('v0.2'), v3 = loadSim('v0.3');
const checks = [];
const b1=[v1,v2,v3].map(bundleCharge);
checks.push(['bug-001 v0.1+v0.2 double-discounted (=19)', b1[0]===19&&b1[1]===19, JSON.stringify(b1.slice(0,2))]);
checks.push(['bug-001 v0.3 single discount (=24)', b1[2]===24, `charge=${b1[2]}`]);
const b2=[v1,v2,v3].map(headPatience);
checks.push(['bug-002 v0.1 head patience never decays (queue>0)', b2[0].queue>0&&b2[0].headPatience===b2[0].headMax, JSON.stringify(b2[0])]);
checks.push(['bug-002 v0.2+v0.3 head patience decays', [b2[1],b2[2]].every(x=>x.queue===0||x.headPatience<x.headMax), JSON.stringify(b2.slice(1))]);
const b3=[v1,v2,v3].map(overflow);
checks.push(['bug-003 v0.1+v0.2 restock overflows capacity', b3[0].stock>b3[0].capacity&&b3[1].stock>b3[1].capacity, JSON.stringify(b3.slice(0,2))]);
checks.push(['bug-003 v0.3 clamped, charged only accepted', b3[2].stock===b3[2].capacity&&b3[2].coins===1000-(b3[2].capacity-12)*7, JSON.stringify(b3[2])]);
const b4=[v1,v2,v3].map(adStack);
checks.push(['bug-004 v0.1+v0.2 ad rewards stack (>=3)', b4[0].adRewards>=3&&b4[1].adRewards>=3, JSON.stringify(b4.slice(0,2))]);
checks.push(['bug-004 v0.3 ad watch guard (exactly 1)', b4[2].adRewards===1, JSON.stringify(b4[2])]);
let fail = 0;
for (const [name, ok, detail] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${name} — ${detail}`); if (!ok) fail++; }
console.log(`bug-checks ${fail === 0 ? 'PASS' : 'FAIL'} (${checks.length - fail}/${checks.length})`);
process.exit(fail === 0 ? 0 : 1);
