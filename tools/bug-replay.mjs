// Replay a tagged version headlessly: node tools/bug-replay.mjs <tag> <seed> [strategy] [profile]
// Extracts the tag via git archive to a temp dir (never in-place checkout).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const [tag, seedArg, strategy, profile] = process.argv.slice(2);
if (!['v0.1','v0.2','v0.3'].includes(tag) || !seedArg) { console.error('usage: bug-replay.mjs <tag> <seed> [strategy] [profile]'); process.exit(2); }
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const tmp = mkdtempSync(join(tmpdir(), 'night-market-replay-'));
try {
  const tar = execFileSync('git', ['archive', tag], { cwd: root, maxBuffer: 256 * 1024 * 1024 });
  execFileSync('tar', ['-x', '-C', tmp], { input: tar });
  const sim = require(join(tmp, 'game/src/sim.js'));
  const r = sim.runSession(Number(seedArg), strategy || 'balanced', profile || 'new_user');
  console.log(JSON.stringify({ tag, seed: Number(seedArg), strategy: strategy || 'balanced',
    profile: profile || 'new_user', result: r.result }, null, 2));
} catch (e) {
  console.error(`FAIL replay ${tag}: ${e.message} (full clone with tags required; shallow/ZIP unsupported)`);
  process.exit(1);
} finally { rmSync(tmp, { recursive: true, force: true }); }
