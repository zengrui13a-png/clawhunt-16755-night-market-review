// Cross-version balance stats on a fixed seed batch (same seeds/profiles/
// strategies per tag) for review/balance-analysis.md.
// Usage: node tools/balance-stats.mjs [seeds=20]
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const N = Number(process.argv[2] || 20);
function loadSim(tag) {
  const tmp = mkdtempSync(join(tmpdir(), 'night-market-bal-'));
  try {
    const tar = execFileSync('git', ['archive', tag], { cwd: root, maxBuffer: 256 * 1024 * 1024 });
    execFileSync('tar', ['-x', '-C', tmp], { input: tar });
    return require(join(tmp, 'game/src/sim.js'));
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}
// Upper median (element floor(N/2) after sort), used consistently in review numbers.
const median = a => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const out = {};
for (const tag of ['v0.1', 'v0.2', 'v0.3']) {
  const sim = loadSim(tag);
  out[tag] = {};
  for (const profile of ['new_user', 'payer', 'returning_user']) {
    for (const strategy of ['balanced', 'premium', 'discount', 'promo', 'shopper', 'adwatcher']) {
      const rows = [];
      for (let seed = 1; seed <= N; seed++) rows.push(sim.runSession(seed, strategy, profile));
      const labels = {};
      rows.forEach(r => { labels[r.result.label] = (labels[r.result.label] || 0) + 1; });
      out[tag][`${profile}/${strategy}`] = {
        netMedian: median(rows.map(r => r.result.netProfit)),
        servedMedian: median(rows.map(r => r.result.served)),
        lostMedian: median(rows.map(r => r.result.lost)),
        lostRateMedian: +median(rows.map(r => r.result.lost / Math.max(1, r.result.served + r.result.lost))).toFixed(3),
        adRewardsMedian: median(rows.map(r => r.result.adRewards)),
        overflowRate: +(rows.filter(r => r.result.overflowed).length / N).toFixed(2),
        labels
      };
    }
  }
}
console.log(JSON.stringify({ seeds: N, stats: out }, null, 2));
